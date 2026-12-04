-- Wavely: yardımcılar ve rezervasyon fonksiyonları
-- bookings tablosuna istemci doğrudan yazamaz; tüm geçişler buradaki fonksiyonlardan geçer.

-- ---------------------------------------------------------------------------
-- Yetki yardımcıları
-- ---------------------------------------------------------------------------
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;

create function is_school_staff(p_school uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from school_members
    where school_id = p_school and profile_id = auth.uid()
  );
$$;

-- Ziyaretçiye görünen okullar: doğrulanmış ve sahiplenilmemiş
create function school_is_public(p_school uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from schools where id = p_school and status in ('verified', 'unclaimed')
  );
$$;

create function touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger schools_touch before update on schools
  for each row execute function touch_updated_at();
create trigger bookings_touch before update on bookings
  for each row execute function touch_updated_at();

-- Sertifika doğrulaması yalnızca admin tarafından yapılır
create function guard_certification_verified() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    if tg_op = 'INSERT' then
      new.verified := false;
    else
      new.verified := old.verified;
    end if;
  end if;
  return new;
end;
$$;

create trigger instructor_certifications_guard
  before insert or update on instructor_certifications
  for each row execute function guard_certification_verified();

-- ---------------------------------------------------------------------------
-- İptal politikası: okulun kuralı yoksa platform varsayılanı
-- ---------------------------------------------------------------------------
create function effective_cancellation_policy(p_school uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'source', case when school_id is null then 'platform' else 'school' end,
    'free_cancel_hours', free_cancel_hours,
    'late_cancel_refund_pct', late_cancel_refund_pct,
    'no_show_refund_pct', no_show_refund_pct,
    'weather_full_refund', weather_full_refund
  )
  from cancellation_policies
  where school_id = p_school or school_id is null
  order by school_id nulls last
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Olay günlüğü ve bildirim yardımcıları
-- ---------------------------------------------------------------------------
create function log_booking_event(
  p_booking uuid, p_from booking_status, p_to booking_status, p_reason text default null
) returns void
language sql security definer set search_path = public as $$
  insert into booking_events (booking_id, from_status, to_status, actor_id, reason)
  values (p_booking, p_from, p_to, auth.uid(), p_reason);
$$;

create function notify_school_staff(p_school uuid, p_type text, p_payload jsonb) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, type, payload)
  select profile_id, p_type, p_payload from school_members where school_id = p_school;
$$;

create function notify_user(p_user uuid, p_type text, p_payload jsonb) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, type, payload) values (p_user, p_type, p_payload);
$$;

-- ---------------------------------------------------------------------------
-- create_booking
--   Ders (instant): p_slot zorunlu; yer varsa anında 'confirmed'.
--   Kiralama/paket (request): p_starts_at zorunlu; 'requested', 12 saatte düşer.
--   p_items: kiralama için [{"rental_item_id": "...", "quantity": 1}, ...]
-- ---------------------------------------------------------------------------
create function create_booking(
  p_service uuid,
  p_participants int,
  p_slot uuid default null,
  p_starts_at timestamptz default null,
  p_instructor uuid default null,
  p_note text default null,
  p_items jsonb default '[]'::jsonb
) returns bookings
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_service services;
  v_school schools;
  v_slot availability_slots;
  v_booking bookings;
  v_item jsonb;
  v_starts timestamptz;
  v_instructor uuid := p_instructor;
  v_status booking_status;
begin
  if v_user is null then
    raise exception 'auth_required' using errcode = '28000';
  end if;
  if p_participants is null or p_participants < 1 then
    raise exception 'invalid_participants' using errcode = '22023';
  end if;

  select * into v_service from services where id = p_service and is_active;
  if not found then
    raise exception 'service_not_found' using errcode = 'P0002';
  end if;

  select * into v_school from schools where id = v_service.school_id;
  if v_school.status <> 'verified' then
    raise exception 'school_not_bookable' using errcode = '22023';
  end if;

  if p_participants > v_service.max_participants then
    raise exception 'too_many_participants' using errcode = '22023';
  end if;

  if v_instructor is not null and not exists (
    select 1 from instructors
    where id = v_instructor and school_id = v_school.id and is_active
  ) then
    raise exception 'instructor_not_found' using errcode = 'P0002';
  end if;

  if v_service.booking_mode = 'instant' then
    if p_slot is null then
      raise exception 'slot_required' using errcode = '22023';
    end if;

    -- Kapasiteyi kilitleyerek kontrol et (eşzamanlı çift rezervasyonu önler)
    select * into v_slot from availability_slots
    where id = p_slot and service_id = v_service.id
    for update;
    if not found then
      raise exception 'slot_not_found' using errcode = 'P0002';
    end if;
    if v_slot.starts_at <= now() then
      raise exception 'slot_in_past' using errcode = '22023';
    end if;
    if v_slot.booked_count + p_participants > v_slot.capacity then
      raise exception 'slot_full' using errcode = '23514';
    end if;
    if v_instructor is not null and v_slot.instructor_id is not null
       and v_slot.instructor_id <> v_instructor then
      raise exception 'instructor_mismatch' using errcode = '22023';
    end if;

    update availability_slots
      set booked_count = booked_count + p_participants
      where id = v_slot.id;

    v_starts := v_slot.starts_at;
    v_instructor := coalesce(v_instructor, v_slot.instructor_id);
    v_status := 'confirmed';
  else
    if p_starts_at is null or p_starts_at <= now() then
      raise exception 'invalid_start_time' using errcode = '22023';
    end if;
    v_starts := p_starts_at;
    v_status := 'requested';
  end if;

  insert into bookings (
    user_id, school_id, service_id, instructor_id, slot_id, starts_at, participants,
    status, total_price, currency, cancellation_snapshot, note, expires_at
  ) values (
    v_user, v_school.id, v_service.id, v_instructor, v_slot.id, v_starts, p_participants,
    v_status, v_service.price * p_participants, v_service.currency,
    effective_cancellation_policy(v_school.id), p_note,
    case when v_status = 'requested' then now() + interval '12 hours' end
  ) returning * into v_booking;

  -- Kiralama kalemleri (yalnızca bu okulun envanterinden)
  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    if not exists (
      select 1 from rental_items
      where id = (v_item ->> 'rental_item_id')::uuid and school_id = v_school.id and is_active
    ) then
      raise exception 'rental_item_not_found' using errcode = 'P0002';
    end if;
    insert into booking_items (booking_id, rental_item_id, quantity)
    values (v_booking.id, (v_item ->> 'rental_item_id')::uuid, greatest(coalesce((v_item ->> 'quantity')::int, 1), 1));
  end loop;

  perform log_booking_event(v_booking.id, null, v_status);
  perform notify_school_staff(
    v_school.id,
    case when v_status = 'confirmed' then 'booking_confirmed' else 'booking_requested' end,
    jsonb_build_object('booking_id', v_booking.id)
  );

  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- respond_to_booking: okul talebi onaylar, reddeder veya başka saat önerir
-- ---------------------------------------------------------------------------
create function respond_to_booking(
  p_booking uuid,
  p_action text,                       -- 'confirm' | 'decline' | 'propose'
  p_proposed_starts_at timestamptz default null,
  p_reason text default null
) returns bookings
language plpgsql security definer set search_path = public as $$
declare
  v_booking bookings;
  v_to booking_status;
begin
  select * into v_booking from bookings where id = p_booking for update;
  if not found or not (is_school_staff(v_booking.school_id) or is_admin()) then
    raise exception 'booking_not_found' using errcode = 'P0002';
  end if;
  if v_booking.status <> 'requested' then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  if p_action = 'confirm' then
    v_to := 'confirmed';
  elsif p_action = 'decline' then
    v_to := 'declined';
  elsif p_action = 'propose' then
    if p_proposed_starts_at is null or p_proposed_starts_at <= now() then
      raise exception 'invalid_start_time' using errcode = '22023';
    end if;
    v_to := 'alternative_proposed';
  else
    raise exception 'invalid_action' using errcode = '22023';
  end if;

  update bookings set
    status = v_to,
    proposed_starts_at = case when v_to = 'alternative_proposed' then p_proposed_starts_at end,
    status_reason = p_reason,
    expires_at = case when v_to = 'alternative_proposed' then now() + interval '24 hours' end
  where id = p_booking
  returning * into v_booking;

  perform log_booking_event(p_booking, 'requested', v_to, p_reason);
  perform notify_user(v_booking.user_id, 'booking_' || v_to::text, jsonb_build_object('booking_id', p_booking));
  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- respond_to_alternative: kullanıcı okulun önerdiği saati kabul eder veya reddeder
-- ---------------------------------------------------------------------------
create function respond_to_alternative(p_booking uuid, p_accept boolean) returns bookings
language plpgsql security definer set search_path = public as $$
declare
  v_booking bookings;
  v_to booking_status := case when p_accept then 'confirmed' else 'cancelled_by_user' end;
begin
  select * into v_booking from bookings where id = p_booking for update;
  if not found or v_booking.user_id <> auth.uid() then
    raise exception 'booking_not_found' using errcode = 'P0002';
  end if;
  if v_booking.status <> 'alternative_proposed' then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  update bookings set
    status = v_to,
    starts_at = case when p_accept then proposed_starts_at else starts_at end,
    refund_pct = case when p_accept then null else 100 end,
    expires_at = null
  where id = p_booking
  returning * into v_booking;

  perform log_booking_event(p_booking, 'alternative_proposed', v_to);
  perform notify_school_staff(v_booking.school_id, 'booking_' || v_to::text, jsonb_build_object('booking_id', p_booking));
  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- cancel_booking
--   Kullanıcı: rezervasyon anındaki kurala göre iade oranı hesaplanır.
--   Okul: tam iade; p_weather = true ise 'cancelled_weather'.
-- ---------------------------------------------------------------------------
create function refund_pct_for_user_cancel(p_snapshot jsonb, p_starts_at timestamptz, p_at timestamptz)
returns int
language sql immutable as $$
  select case
    when p_starts_at - p_at >= make_interval(hours => (p_snapshot ->> 'free_cancel_hours')::int) then 100
    else (p_snapshot ->> 'late_cancel_refund_pct')::int
  end;
$$;

create function cancel_booking(p_booking uuid, p_reason text default null, p_weather boolean default false)
returns bookings
language plpgsql security definer set search_path = public as $$
declare
  v_booking bookings;
  v_from booking_status;
  v_to booking_status;
  v_refund int;
  v_is_user boolean;
  v_is_staff boolean;
begin
  select * into v_booking from bookings where id = p_booking for update;
  if not found then
    raise exception 'booking_not_found' using errcode = 'P0002';
  end if;
  v_is_user := v_booking.user_id = auth.uid();
  v_is_staff := is_school_staff(v_booking.school_id) or is_admin();
  if not (v_is_user or v_is_staff) then
    raise exception 'booking_not_found' using errcode = 'P0002';
  end if;
  v_from := v_booking.status;
  if v_from not in ('requested', 'alternative_proposed', 'confirmed') then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  if v_is_staff and not v_is_user then
    v_to := case when p_weather then 'cancelled_weather' else 'cancelled_by_school' end;
    v_refund := 100;
  else
    v_to := 'cancelled_by_user';
    if v_from = 'confirmed' then
      if v_booking.starts_at <= now() then
        raise exception 'booking_already_started' using errcode = '22023';
      end if;
      v_refund := refund_pct_for_user_cancel(v_booking.cancellation_snapshot, v_booking.starts_at, now());
    else
      v_refund := 100;  -- henüz onaylanmamış talep
    end if;
  end if;

  if v_booking.slot_id is not null and v_from = 'confirmed' then
    update availability_slots
      set booked_count = greatest(booked_count - v_booking.participants, 0)
      where id = v_booking.slot_id;
  end if;

  update bookings set status = v_to, refund_pct = v_refund, status_reason = p_reason, expires_at = null
  where id = p_booking
  returning * into v_booking;

  perform log_booking_event(p_booking, v_from, v_to, p_reason);
  if v_to = 'cancelled_by_user' then
    perform notify_school_staff(v_booking.school_id, 'booking_cancelled_by_user', jsonb_build_object('booking_id', p_booking));
  else
    perform notify_user(v_booking.user_id, 'booking_' || v_to::text, jsonb_build_object('booking_id', p_booking));
  end if;
  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- complete_booking: ders saati geçtikten sonra okul tamamlandı / gelmedi işaretler
-- ---------------------------------------------------------------------------
create function complete_booking(p_booking uuid, p_no_show boolean default false) returns bookings
language plpgsql security definer set search_path = public as $$
declare
  v_booking bookings;
  v_to booking_status := case when p_no_show then 'no_show' else 'completed' end;
begin
  select * into v_booking from bookings where id = p_booking for update;
  if not found or not (is_school_staff(v_booking.school_id) or is_admin()) then
    raise exception 'booking_not_found' using errcode = 'P0002';
  end if;
  if v_booking.status <> 'confirmed' or v_booking.starts_at > now() then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  update bookings set
    status = v_to,
    refund_pct = case when p_no_show then (cancellation_snapshot ->> 'no_show_refund_pct')::int end
  where id = p_booking
  returning * into v_booking;

  perform log_booking_event(p_booking, 'confirmed', v_to);
  if v_to = 'completed' then
    perform notify_user(v_booking.user_id, 'review_requested', jsonb_build_object('booking_id', p_booking));
  end if;
  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- expire_stale_bookings: pg_cron ile 5 dakikada bir çalışır
-- ---------------------------------------------------------------------------
create function expire_stale_bookings() returns int
language plpgsql security definer set search_path = public as $$
declare
  v_count int := 0;
  r record;
begin
  for r in
    select id, user_id, status from bookings
    where status in ('requested', 'alternative_proposed') and expires_at < now()
    for update skip locked
  loop
    update bookings set
      status = case when r.status = 'requested' then 'expired'::booking_status else 'cancelled_by_user'::booking_status end,
      refund_pct = 100,
      expires_at = null
    where id = r.id;
    insert into booking_events (booking_id, from_status, to_status, reason)
    values (r.id, r.status,
            case when r.status = 'requested' then 'expired'::booking_status else 'cancelled_by_user'::booking_status end,
            'timeout');
    perform notify_user(r.user_id, 'booking_expired', jsonb_build_object('booking_id', r.id));
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- Okul kaydı ve sahiplenme
-- ---------------------------------------------------------------------------
create function register_school(p_spot uuid, p_name text, p_slug text, p_phone text default null)
returns schools
language plpgsql security definer set search_path = public as $$
declare
  v_school schools;
begin
  if auth.uid() is null then
    raise exception 'auth_required' using errcode = '28000';
  end if;
  insert into schools (spot_id, name, slug, phone, status)
  values (p_spot, p_name, p_slug, p_phone, 'pending')
  returning * into v_school;
  insert into school_members (school_id, profile_id, role) values (v_school.id, auth.uid(), 'owner');
  return v_school;
end;
$$;

create function review_claim(p_claim uuid, p_approve boolean) returns claim_requests
language plpgsql security definer set search_path = public as $$
declare
  v_claim claim_requests;
begin
  if not is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update claim_requests set
    status = case when p_approve then 'approved'::claim_status else 'rejected'::claim_status end,
    reviewed_by = auth.uid(), reviewed_at = now()
  where id = p_claim and status = 'pending'
  returning * into v_claim;
  if not found then
    raise exception 'claim_not_found' using errcode = 'P0002';
  end if;
  if p_approve then
    insert into school_members (school_id, profile_id, role)
    values (v_claim.school_id, v_claim.profile_id, 'owner')
    on conflict do nothing;
    update schools set status = 'verified' where id = v_claim.school_id;
    update claim_requests set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now()
    where school_id = v_claim.school_id and status = 'pending';
  end if;
  return v_claim;
end;
$$;

-- ---------------------------------------------------------------------------
-- Yorumlar: okul/eğitmen bilgisi rezervasyondan gelir, puan ortalaması güncellenir
-- ---------------------------------------------------------------------------
create function reviews_fill_from_booking() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_booking bookings;
begin
  select * into v_booking from bookings where id = new.booking_id;
  new.user_id := v_booking.user_id;
  new.school_id := v_booking.school_id;
  new.instructor_id := v_booking.instructor_id;
  return new;
end;
$$;

create trigger reviews_fill before insert on reviews
  for each row execute function reviews_fill_from_booking();

create function refresh_school_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_school uuid := coalesce(new.school_id, old.school_id);
begin
  update schools s set
    rating_avg = coalesce((select round(avg(rating)::numeric, 1) from reviews where school_id = v_school and not is_hidden), 0),
    rating_count = (select count(*) from reviews where school_id = v_school and not is_hidden)
  where s.id = v_school;
  return null;
end;
$$;

create trigger reviews_rating after insert or update or delete on reviews
  for each row execute function refresh_school_rating();

-- ---------------------------------------------------------------------------
-- Fonksiyon yetkileri: varsayılan PUBLIC yürütmeyi kaldır
-- ---------------------------------------------------------------------------
revoke execute on function
  create_booking(uuid, int, uuid, timestamptz, uuid, text, jsonb),
  respond_to_booking(uuid, text, timestamptz, text),
  respond_to_alternative(uuid, boolean),
  cancel_booking(uuid, text, boolean),
  complete_booking(uuid, boolean),
  register_school(uuid, text, text, text),
  review_claim(uuid, boolean),
  expire_stale_bookings(),
  log_booking_event(uuid, booking_status, booking_status, text),
  notify_school_staff(uuid, text, jsonb),
  notify_user(uuid, text, jsonb)
from public, anon, authenticated;

grant execute on function
  create_booking(uuid, int, uuid, timestamptz, uuid, text, jsonb),
  respond_to_booking(uuid, text, timestamptz, text),
  respond_to_alternative(uuid, boolean),
  cancel_booking(uuid, text, boolean),
  complete_booking(uuid, boolean),
  register_school(uuid, text, text, text),
  review_claim(uuid, boolean)
to authenticated;

grant execute on function expire_stale_bookings() to service_role;
