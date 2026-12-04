-- Wavely: Row Level Security
-- Supabase varsayılan olarak anon/authenticated rollerine tablo yetkisi verir; sınırı RLS çizer.

alter table profiles enable row level security;
alter table sports enable row level security;
alter table regions enable row level security;
alter table spots enable row level security;
alter table brands enable row level security;
alter table schools enable row level security;
alter table school_members enable row level security;
alter table school_sports enable row level security;
alter table school_brands enable row level security;
alter table school_media enable row level security;
alter table instructors enable row level security;
alter table instructor_certifications enable row level security;
alter table cancellation_policies enable row level security;
alter table services enable row level security;
alter table rental_items enable row level security;
alter table availability_slots enable row level security;
alter table bookings enable row level security;
alter table booking_items enable row level security;
alter table booking_events enable row level security;
alter table reviews enable row level security;
alter table favorites enable row level security;
alter table claim_requests enable row level security;
alter table notifications enable row level security;
alter table push_tokens enable row level security;

-- ---------------------------------------------------------------------------
-- Profiller: herkes kendi profilini görür; is_admin alanını kimse kendisi değiştiremez
-- ---------------------------------------------------------------------------
create policy profiles_select on profiles for select
  using (id = auth.uid() or is_admin());
create policy profiles_update on profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on profiles from anon, authenticated;
grant update (full_name, phone, avatar_url, locale) on profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Herkese açık katalog: okuma serbest, yazma yalnızca admin
-- ---------------------------------------------------------------------------
create policy sports_read on sports for select using (true);
create policy sports_admin on sports for all using (is_admin()) with check (is_admin());

create policy regions_read on regions for select using (true);
create policy regions_admin on regions for all using (is_admin()) with check (is_admin());

create policy spots_read on spots for select using (is_active or is_admin());
create policy spots_admin on spots for all using (is_admin()) with check (is_admin());

create policy brands_read on brands for select using (true);
create policy brands_admin on brands for all using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- Okullar: doğrulanmış ve sahiplenilmemiş okullar herkese açık.
-- Personel profil alanlarını düzenler; durum ve puan alanlarına dokunamaz.
-- Yeni okul yalnızca register_school() ile açılır.
-- ---------------------------------------------------------------------------
create policy schools_read on schools for select
  using (status in ('verified', 'unclaimed') or is_school_staff(id) or is_admin());
create policy schools_staff_update on schools for update
  using (is_school_staff(id)) with check (is_school_staff(id));
create policy schools_admin on schools for all using (is_admin()) with check (is_admin());
revoke insert, update, delete on schools from anon, authenticated;
grant update (name, description, website, instagram, phone, email, address, lat, lng, cover_url, timezone)
  on schools to authenticated;
-- Admin tüm alanları panelden (service role) değiştirir.

create policy school_members_read on school_members for select
  using (profile_id = auth.uid() or is_school_staff(school_id) or is_admin());
create policy school_members_admin on school_members for all using (is_admin()) with check (is_admin());

-- Okula bağlı alt tablolar için ortak kalıp: okul açıksa okunur, personel yazar
create policy school_sports_read on school_sports for select
  using (school_is_public(school_id) or is_school_staff(school_id) or is_admin());
create policy school_sports_write on school_sports for all
  using (is_school_staff(school_id) or is_admin()) with check (is_school_staff(school_id) or is_admin());

create policy school_brands_read on school_brands for select
  using (school_is_public(school_id) or is_school_staff(school_id) or is_admin());
create policy school_brands_write on school_brands for all
  using (is_school_staff(school_id) or is_admin()) with check (is_school_staff(school_id) or is_admin());

create policy school_media_read on school_media for select
  using (school_is_public(school_id) or is_school_staff(school_id) or is_admin());
create policy school_media_write on school_media for all
  using (is_school_staff(school_id) or is_admin()) with check (is_school_staff(school_id) or is_admin());

create policy instructors_read on instructors for select
  using ((is_active and school_is_public(school_id)) or is_school_staff(school_id) or is_admin());
create policy instructors_write on instructors for all
  using (is_school_staff(school_id) or is_admin()) with check (is_school_staff(school_id) or is_admin());

create policy certifications_read on instructor_certifications for select
  using (exists (
    select 1 from instructors i
    where i.id = instructor_id
      and ((i.is_active and school_is_public(i.school_id)) or is_school_staff(i.school_id) or is_admin())
  ));
create policy certifications_write on instructor_certifications for all
  using (exists (select 1 from instructors i where i.id = instructor_id and (is_school_staff(i.school_id) or is_admin())))
  with check (exists (select 1 from instructors i where i.id = instructor_id and (is_school_staff(i.school_id) or is_admin())));

create policy services_read on services for select
  using ((is_active and school_is_public(school_id)) or is_school_staff(school_id) or is_admin());
create policy services_write on services for all
  using (is_school_staff(school_id) or is_admin()) with check (is_school_staff(school_id) or is_admin());

create policy rental_items_read on rental_items for select
  using ((is_active and school_is_public(school_id)) or is_school_staff(school_id) or is_admin());
create policy rental_items_write on rental_items for all
  using (is_school_staff(school_id) or is_admin()) with check (is_school_staff(school_id) or is_admin());

create policy slots_read on availability_slots for select
  using (school_is_public(school_id) or is_school_staff(school_id) or is_admin());
create policy slots_write on availability_slots for all
  using (is_school_staff(school_id) or is_admin()) with check (is_school_staff(school_id) or is_admin());
-- booked_count yalnızca rezervasyon fonksiyonlarıyla değişir
revoke update on availability_slots from anon, authenticated;
grant update (instructor_id, starts_at, ends_at, capacity) on availability_slots to authenticated;

-- İptal politikası: platform kuralı ve açık okulların kuralları herkese görünür
create policy cancellation_read on cancellation_policies for select
  using (school_id is null or school_is_public(school_id) or is_school_staff(school_id) or is_admin());
create policy cancellation_school_write on cancellation_policies for all
  using (school_id is not null and is_school_staff(school_id))
  with check (school_id is not null and is_school_staff(school_id));
create policy cancellation_admin on cancellation_policies for all using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- Rezervasyonlar: okuma kullanıcı + okul personeli; yazma yalnızca fonksiyonlarla
-- ---------------------------------------------------------------------------
create policy bookings_read on bookings for select
  using (user_id = auth.uid() or is_school_staff(school_id) or is_admin());
revoke insert, update, delete on bookings from anon, authenticated;

create policy booking_items_read on booking_items for select
  using (exists (
    select 1 from bookings b where b.id = booking_id
      and (b.user_id = auth.uid() or is_school_staff(b.school_id) or is_admin())
  ));
revoke insert, update, delete on booking_items from anon, authenticated;

create policy booking_events_read on booking_events for select
  using (exists (
    select 1 from bookings b where b.id = booking_id
      and (b.user_id = auth.uid() or is_school_staff(b.school_id) or is_admin())
  ));
revoke insert, update, delete on booking_events from anon, authenticated;

-- Okul personeli rezervasyon sahibinin adını ve telefonunu görebilsin
create policy profiles_school_customers on profiles for select
  using (exists (
    select 1 from bookings b where b.user_id = profiles.id and is_school_staff(b.school_id)
  ));

-- ---------------------------------------------------------------------------
-- Yorumlar: tamamlanmış rezervasyonun sahibi bir kez yazar
-- ---------------------------------------------------------------------------
create policy reviews_read on reviews for select
  using (not is_hidden or user_id = auth.uid() or is_admin());
create policy reviews_insert on reviews for insert
  with check (exists (
    select 1 from bookings b
    where b.id = booking_id and b.user_id = auth.uid() and b.status = 'completed'
  ));
create policy reviews_admin on reviews for all using (is_admin()) with check (is_admin());
revoke update, delete on reviews from anon, authenticated;
grant update (is_hidden) on reviews to authenticated;  -- yalnızca reviews_admin politikasıyla geçer

-- ---------------------------------------------------------------------------
-- Kişisel tablolar
-- ---------------------------------------------------------------------------
create policy favorites_own on favorites for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy claims_read on claim_requests for select
  using (profile_id = auth.uid() or is_admin());
create policy claims_insert on claim_requests for insert
  with check (
    profile_id = auth.uid()
    and status = 'pending'
    and exists (select 1 from schools s where s.id = school_id and s.status = 'unclaimed')
  );
revoke update, delete on claim_requests from anon, authenticated;

create policy notifications_read on notifications for select using (user_id = auth.uid());
create policy notifications_mark_read on notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke insert, update, delete on notifications from anon, authenticated;
grant update (read_at) on notifications to authenticated;

create policy push_tokens_own on push_tokens for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
