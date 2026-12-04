-- Wavely: rezervasyon akışları ve yetki (RLS) testleri
-- Çalıştırma: pnpm db:test  (seed yüklenmiş bir veritabanı bekler)
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;

-- ---------------------------------------------------------------------------
-- Hazırlık (süper kullanıcı)
-- ---------------------------------------------------------------------------
reset role;
select tests.create_user('alice@test.dev', 'Alice Müşteri') as alice \gset
select tests.create_user('bob@test.dev', 'Bob Müşteri') as bob \gset
select tests.create_user('owner@meltem.dev', 'Meltem Sahibi') as meltem_owner \gset
select tests.create_user('owner@poyraz.dev', 'Poyraz Sahibi') as poyraz_owner \gset
select tests.create_user('admin@wavely.dev', 'Admin') as admin \gset
update profiles set is_admin = true where id = :'admin';

select id as meltem from schools where slug = 'meltem-windsurf' \gset
select id as poyraz from schools where slug = 'poyraz-wing' \gset
select id as kuzey from schools where slug = 'kuzey-dalga' \gset
select id as alacati from spots where slug = 'alacati' \gset
insert into school_members (school_id, profile_id, role) values
  (:'meltem', :'meltem_owner', 'owner'), (:'poyraz', :'poyraz_owner', 'owner');

select id as group_svc from services where school_id = :'meltem' and type = 'group_lesson' \gset
select id as private_svc from services where school_id = :'meltem' and type = 'private_lesson' \gset
select id as rental_svc from services where school_id = :'meltem' and type = 'rental' \gset
select id as kuzey_svc from services where school_id = :'kuzey' limit 1 \gset
select id as board from rental_items where school_id = :'meltem' and category = 'board' \gset
select id as poyraz_wing from rental_items where school_id = :'poyraz' and category = 'wing' \gset
select id as slot1 from availability_slots where service_id = :'group_svc' order by starts_at limit 1 \gset
select id as slot2 from availability_slots where service_id = :'group_svc' order by starts_at offset 1 limit 1 \gset
select id as slot3 from availability_slots where service_id = :'group_svc' order by starts_at offset 2 limit 1 \gset
select id as pslot from availability_slots where service_id = :'private_svc' order by starts_at limit 1 \gset

select tests.ok((select count(*) from spots) = 11, 'seed: 11 spot');
select tests.ok((select booking_mode from services where id = :'group_svc') = 'instant', 'grup dersi anında onaylı');
select tests.ok((select booking_mode from services where id = :'private_svc') = 'instant', 'özel ders anında onaylı');
select tests.ok((select booking_mode from services where id = :'rental_svc') = 'request', 'kiralama talep usulü');
select tests.ok(not exists (select 1 from services where type = 'package' and booking_mode = 'instant'), 'paketler talep usulü');

-- ---------------------------------------------------------------------------
-- Ziyaretçi (anon)
-- ---------------------------------------------------------------------------
reset role;
select tests.login_anon();
select tests.ok((select count(*) from schools) = 4, 'ziyaretçi doğrulanmış + sahiplenilmemiş okulları görür, bekleyeni görmez');
select tests.ok((select count(*) from instructors) = 5, 'ziyaretçi açık okulların eğitmenlerini görür');
select tests.ok((select count(*) from cancellation_policies where school_id is null) = 1, 'platform iptal kuralı herkese açık');
select tests.ok((select count(*) from bookings) = 0, 'ziyaretçi rezervasyon göremez');
select tests.throws(format('select create_booking(%L, 1, %L)', :'group_svc', :'slot1'), 'permission denied', 'ziyaretçi rezervasyon yapamaz');

-- ---------------------------------------------------------------------------
-- Anında onaylı ders
-- ---------------------------------------------------------------------------
reset role;
select tests.login(:'alice');
select (create_booking(:'group_svc', 2, :'slot1')).id as b_group \gset
select tests.ok((select status from bookings where id = :'b_group') = 'confirmed', 'grup dersi anında onaylandı');
select tests.ok((select total_price from bookings where id = :'b_group') = 5000, 'fiyat = kişi başı x kişi');
select tests.ok((select cancellation_snapshot ->> 'source' from bookings where id = :'b_group') = 'school', 'okulun kendi iptal kuralı kopyalandı');
select tests.ok((select (cancellation_snapshot ->> 'free_cancel_hours')::int from bookings where id = :'b_group') = 12, 'okul kuralı: 12 saat');
select tests.ok((select booked_count from availability_slots where id = :'slot1') = 2, 'slot kapasitesi düştü');
select tests.throws(format('select create_booking(%L, 3, %L)', :'group_svc', :'slot1'), 'slot_full', 'kapasite aşılamaz');
select tests.throws(format('select create_booking(%L, 5, %L)', :'group_svc', :'slot2'), 'too_many_participants', 'grup üst sınırı');
select tests.throws(format('select create_booking(%L, 1)', :'group_svc'), 'slot_required', 'ders için slot zorunlu');
select tests.throws(format('select create_booking(%L, 1, null, now() + interval ''1 day'')', :'kuzey_svc'), 'school_not_bookable', 'sahiplenilmemiş okul rezervasyon almaz');
select tests.throws(format('update bookings set status = ''completed'' where id = %L', :'b_group'), 'permission denied', 'istemci rezervasyonu doğrudan değiştiremez');
select tests.throws(format('update profiles set is_admin = true where id = %L', :'alice'), 'permission denied', 'kullanıcı kendini admin yapamaz');

select (create_booking(:'private_svc', 1, :'pslot')).id as b_private \gset
select tests.ok((select instructor_id is not null from bookings where id = :'b_private'), 'özel derste slotun eğitmeni atanır');

-- ---------------------------------------------------------------------------
-- Talep usulü kiralama
-- ---------------------------------------------------------------------------
select (create_booking(:'rental_svc', 1, null, now() + interval '2 days', null, 'Seviye: orta',
        jsonb_build_array(jsonb_build_object('rental_item_id', :'board', 'quantity', 1)))).id as b_rent \gset
select tests.ok((select status from bookings where id = :'b_rent') = 'requested', 'kiralama talep olarak oluştu');
select tests.ok((select expires_at between now() + interval '11 hours' and now() + interval '13 hours' from bookings where id = :'b_rent'), 'talep 12 saatte düşecek');
select tests.ok((select count(*) from booking_items where booking_id = :'b_rent') = 1, 'kiralama kalemi kaydedildi');
select tests.throws(format('select create_booking(%L, 1, null, now() + interval ''2 days'', null, null, %L::jsonb)',
  :'rental_svc', jsonb_build_array(jsonb_build_object('rental_item_id', :'poyraz_wing'))::text), 'rental_item_not_found', 'başka okulun ekipmanı kiralanamaz');

-- ---------------------------------------------------------------------------
-- Görünürlük
-- ---------------------------------------------------------------------------
reset role;
select tests.login(:'bob');
select tests.ok((select count(*) from bookings) = 0, 'başka kullanıcının rezervasyonları görünmez');
reset role;
select tests.login(:'poyraz_owner');
select tests.ok((select count(*) from bookings) = 0, 'başka okulun rezervasyonları görünmez');
select tests.ok((select count(*) from profiles where id = :'alice') = 0, 'başka okul müşteri profilini göremez');
select tests.throws(format('select respond_to_booking(%L, ''confirm'')', :'b_rent'), 'booking_not_found', 'başka okul talebi yanıtlayamaz');
reset role;
select tests.login(:'meltem_owner');
select tests.ok((select count(*) from bookings) = 3, 'okul kendi rezervasyonlarını görür');
select tests.ok((select full_name from profiles where id = :'alice') = 'Alice Müşteri', 'okul müşterisinin adını görür');
select tests.ok((select count(*) from notifications where type = 'booking_requested') = 1, 'okula talep bildirimi düştü');

-- ---------------------------------------------------------------------------
-- Okul alternatif saat önerir, kullanıcı kabul eder
-- ---------------------------------------------------------------------------
select respond_to_booking(:'b_rent', 'propose', now() + interval '3 days', 'Sabah rüzgâr daha uygun');
select tests.ok((select status from bookings where id = :'b_rent') = 'alternative_proposed', 'alternatif önerildi');
reset role;
select tests.login(:'alice');
select respond_to_alternative(:'b_rent', true);
select tests.ok((select status = 'confirmed' and starts_at > now() + interval '2 days 23 hours' from bookings where id = :'b_rent'), 'kullanıcı kabul etti, yeni saat geçerli');
select tests.ok((select count(*) from booking_events where booking_id = :'b_rent') = 3, 'durum geçmişi tutuldu');

-- ---------------------------------------------------------------------------
-- İptal ve iade
-- ---------------------------------------------------------------------------
select cancel_booking(:'b_group', 'Plan değişti');
select tests.ok((select status = 'cancelled_by_user' and refund_pct = 100 from bookings where id = :'b_group'), 'erken iptal: tam iade');
select tests.ok((select booked_count from availability_slots where id = :'slot1') = 0, 'iptalde kapasite geri açıldı');

select (create_booking(:'group_svc', 1, :'slot2')).id as b_late \gset
reset role;
update availability_slots set starts_at = now() + interval '2 hours', ends_at = now() + interval '4 hours' where id = :'slot2';
update bookings set starts_at = now() + interval '2 hours' where id = :'b_late';
select tests.login(:'alice');
select cancel_booking(:'b_late');
select tests.ok((select refund_pct from bookings where id = :'b_late') = 50, 'geç iptal: okul kuralına göre %50');

select (create_booking(:'group_svc', 1, :'slot3')).id as b_weather \gset
reset role;
select tests.login(:'meltem_owner');
select cancel_booking(:'b_weather', 'Rüzgâr yok', true);
select tests.ok((select status = 'cancelled_weather' and refund_pct = 100 from bookings where id = :'b_weather'), 'hava iptali: tam iade');

-- ---------------------------------------------------------------------------
-- Ders tamamlanır, yorum yazılır
-- ---------------------------------------------------------------------------
reset role;
update bookings set starts_at = now() - interval '3 hours' where id = :'b_private';
select tests.login(:'alice');
select tests.throws(format('insert into reviews (booking_id, rating) values (%L, 5)', :'b_private'), 'row-level security', 'tamamlanmamış derse yorum yazılamaz');
reset role;
select tests.login(:'meltem_owner');
select complete_booking(:'b_private');
reset role;
select tests.login(:'bob');
select tests.throws(format('insert into reviews (booking_id, rating) values (%L, 1)', :'b_private'), 'row-level security', 'başkasının dersine yorum yazılamaz');
reset role;
select tests.login(:'alice');
insert into reviews (booking_id, rating, comment) values (:'b_private', 5, 'Harika ders!');
select tests.throws(format('insert into reviews (booking_id, rating) values (%L, 4)', :'b_private'), 'duplicate key', 'rezervasyon başına tek yorum');
reset role;
select tests.ok((select rating_avg = 5.0 and rating_count = 1 from schools where id = :'meltem'), 'okul puanı güncellendi');
select tests.ok((select school_id from reviews where booking_id = :'b_private') = :'meltem', 'yorumun okulu rezervasyondan geldi');

-- ---------------------------------------------------------------------------
-- Zaman aşımı
-- ---------------------------------------------------------------------------
select tests.login(:'alice');
select (create_booking(:'rental_svc', 1, null, now() + interval '1 day')).id as b_stale \gset
reset role;
update bookings set expires_at = now() - interval '1 minute' where id = :'b_stale';
select tests.ok(expire_stale_bookings() = 1, 'zaman aşımı işi 1 talebi düşürdü');
select tests.ok((select status from bookings where id = :'b_stale') = 'expired', 'yanıtsız talep expired');

-- ---------------------------------------------------------------------------
-- Okul yönetimi
-- ---------------------------------------------------------------------------
select tests.login(:'meltem_owner');
update schools set description = '{"tr": "Yeni açıklama", "en": "New description"}' where id = :'meltem';
select tests.ok((select description ->> 'tr' from schools where id = :'meltem') = 'Yeni açıklama', 'okul profilini düzenleyebilir');
select tests.throws(format('update schools set status = ''suspended'' where id = %L', :'meltem'), 'permission denied', 'okul durumunu değiştiremez');
select tests.throws(format('update schools set rating_avg = 5 where id = %L', :'meltem'), 'permission denied', 'puanı değiştiremez');
select tests.throws(format('update availability_slots set booked_count = 0 where id = %L', :'slot1'), 'permission denied', 'slot doluluğunu elle değiştiremez');
insert into instructor_certifications (instructor_id, issuer, level, verified)
select id, 'IWO', 'Level 1', true from instructors where school_id = :'meltem' limit 1;
select tests.ok((select count(*) from instructor_certifications where issuer = 'IWO' and level = 'Level 1' and verified) = 0, 'okul sertifikayı kendi doğrulayamaz');
select tests.throws(format('insert into cancellation_policies (school_id, free_cancel_hours, late_cancel_refund_pct) values (%L, 80, 0)', :'poyraz'), 'row-level security', 'başka okulun iptal kuralı yazılamaz');
reset role;
select tests.login(:'poyraz_owner');
select tests.throws(format('insert into cancellation_policies (school_id, free_cancel_hours, late_cancel_refund_pct) values (%L, 80, 0)', :'poyraz'), 'check constraint', 'ücretsiz iptal en fazla 72 saat');
insert into cancellation_policies (school_id, free_cancel_hours, late_cancel_refund_pct) values (:'poyraz', 48, 30);
select tests.ok((select (effective_cancellation_policy(:'poyraz') ->> 'free_cancel_hours')::int) = 48, 'okul kendi iptal kuralını koyar');
select tests.ok((select effective_cancellation_policy(:'kuzey') ->> 'source') = 'platform', 'kuralı olmayan okulda platform varsayılanı');
select tests.throws(format('insert into instructors (school_id, name) values (%L, ''X'')', :'meltem'), 'row-level security', 'başka okula eğitmen eklenemez');

-- ---------------------------------------------------------------------------
-- Okul kaydı ve sahiplenme
-- ---------------------------------------------------------------------------
reset role;
select tests.login(:'bob');
select (register_school(:'alacati', 'Bob Wind', 'bob-wind')).id as bob_school \gset
select tests.ok((select status from schools where id = :'bob_school') = 'pending', 'yeni okul onay bekler');
select tests.ok(is_school_staff(:'bob_school'), 'kayıt olan okulun sahibi olur');
reset role;
select tests.login(:'alice');
insert into claim_requests (school_id, profile_id, message) values (:'kuzey', :'alice', 'Okulun sahibiyim');
select tests.throws(format('insert into claim_requests (school_id, profile_id) values (%L, %L)', :'meltem', :'alice'), 'row-level security', 'doğrulanmış okul sahiplenilemez');
select tests.throws(format('select review_claim(id, true) from claim_requests where school_id = %L', :'kuzey'), 'forbidden', 'kullanıcı talebi onaylayamaz');
reset role;
select tests.login(:'admin');
select review_claim(id, true) from claim_requests where school_id = :'kuzey';
reset role;
select tests.ok((select status from schools where id = :'kuzey') = 'verified', 'onaylanan okul doğrulandı');
select tests.ok(exists (select 1 from school_members where school_id = :'kuzey' and profile_id = :'alice' and role = 'owner'), 'talep sahibi okulun sahibi oldu');

\echo 'Tüm testler geçti.'
