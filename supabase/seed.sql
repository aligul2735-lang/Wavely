-- Wavely: geliştirme verisi
-- Spot koordinatları yaklaşıktır; okullar ve eğitmenler kurgusaldır (gerçek okulları temsil etmez).

-- Platform varsayılan iptal kuralı
insert into cancellation_policies (school_id, free_cancel_hours, late_cancel_refund_pct, no_show_refund_pct, weather_full_refund, note)
values (null, 24, 50, 0, true,
  '{"tr": "Derse 24 saatten fazla varken ücretsiz iptal; daha geç iptalde %50 iade; gelmemede iade yok. Hava nedeniyle iptalde tam iade.",
    "en": "Free cancellation more than 24 hours before the lesson; 50% refund for later cancellations; no refund for no-shows. Full refund if cancelled due to weather."}');

-- Sporlar ve ilk kez deneyenler için rehber
insert into sports (slug, name, sort_order, beginner_guide) values
('windsurf', '{"tr": "Windsurf", "en": "Windsurfing"}', 1,
 '{"tr": {"intro": "Rüzgârı yelkenle yakalayıp tahta üzerinde ilerlediğin spor. Hafif rüzgârda ve sığ suda öğrenmesi en kolay su sporlarından biridir.",
          "lessons": "Temel denge ve yelken kontrolü için genelde 3-6 saatlik ders yeterli; bağımsız kaymak için 10-12 saat.",
          "bring": ["Mayo", "Güneş kremi", "Havlu", "Su", "İnce tişört veya likra"],
          "provided": ["Tahta ve yelken", "Wetsuit", "Can yeleği"]},
   "en": {"intro": "You catch the wind with a sail and glide on a board. In light wind and shallow water it is one of the easiest water sports to learn.",
          "lessons": "3-6 hours usually cover basic balance and sail control; about 10-12 hours to sail independently.",
          "bring": ["Swimwear", "Sunscreen", "Towel", "Water", "Thin T-shirt or rash guard"],
          "provided": ["Board and sail", "Wetsuit", "Life vest"]}}'),
('kitesurf', '{"tr": "Kitesurf", "en": "Kitesurfing"}', 2,
 '{"tr": {"intro": "Büyük bir uçurtma ile çekilerek tahta üzerinde kaydığın spor. Güvenlik eğitimi önemlidir, ilk dersler karada uçurtma kontrolüyle başlar.",
          "lessons": "Bağımsız kaymaya başlamak için genelde 9-12 saatlik kurs gerekir.",
          "bring": ["Mayo", "Güneş kremi", "Havlu", "Su"],
          "provided": ["Uçurtma ve bar", "Trapez", "Tahta", "Kask ve yelek", "Telsiz (okula göre)"]},
   "en": {"intro": "A large kite pulls you across the water on a board. Safety training matters; first lessons start on land with kite control.",
          "lessons": "A 9-12 hour course is typical before riding independently.",
          "bring": ["Swimwear", "Sunscreen", "Towel", "Water"],
          "provided": ["Kite and bar", "Harness", "Board", "Helmet and vest", "Radio (depends on school)"]}}'),
('wingfoil', '{"tr": "Wingfoil", "en": "Wing foiling"}', 3,
 '{"tr": {"intro": "Elde tutulan şişme bir kanat ve suyun üzerinde yükselen foil tahtasıyla yapılır. Windsurf veya kite deneyimi işini kolaylaştırır.",
          "lessons": "Kanat kontrolü ve büyük tahtayla kayma 2-4 saatte; foil üzerinde uçmak birkaç seans sürer.",
          "bring": ["Mayo", "Güneş kremi", "Havlu", "Su"],
          "provided": ["Kanat", "Foil tahta", "Kask ve yelek", "Wetsuit"]},
   "en": {"intro": "A hand-held inflatable wing and a foil board that lifts above the water. Windsurf or kite experience helps.",
          "lessons": "Wing control and riding a large board take 2-4 hours; flying on the foil takes several sessions.",
          "bring": ["Swimwear", "Sunscreen", "Towel", "Water"],
          "provided": ["Wing", "Foil board", "Helmet and vest", "Wetsuit"]}}'),
('surf', '{"tr": "Dalga sörfü", "en": "Surfing"}', 4,
 '{"tr": {"intro": "Dalganın gücüyle tahta üzerinde ayağa kalkıp kaydığın spor. Türkiye''de en iyi dalgalar Karadeniz kıyısında, özellikle sonbahar ve kışta.",
          "lessons": "İlk derste köpük dalgada ayağa kalkmak mümkün; düzenli kaymak için 5-10 ders.",
          "bring": ["Mayo", "Havlu", "Su"],
          "provided": ["Soft-top sörf tahtası", "Wetsuit (mevsime göre kalın)"]},
   "en": {"intro": "You ride a wave on a board. In Turkey the best waves are on the Black Sea coast, especially in autumn and winter.",
          "lessons": "Standing up in whitewater is possible in the first lesson; 5-10 lessons to ride consistently.",
          "bring": ["Swimwear", "Towel", "Water"],
          "provided": ["Soft-top surfboard", "Wetsuit (thicker in cold months)"]}}');

-- Bölgeler
insert into regions (slug, name, sort_order) values
('ege', '{"tr": "Ege", "en": "Aegean"}', 1),
('akdeniz', '{"tr": "Akdeniz", "en": "Mediterranean"}', 2),
('marmara', '{"tr": "Marmara", "en": "Marmara"}', 3),
('karadeniz', '{"tr": "Karadeniz", "en": "Black Sea"}', 4);

-- Spotlar (koordinatlar yaklaşık)
insert into spots (region_id, slug, name, description, lat, lng, sports, wind_directions, season_months, level)
select r.id, v.slug, v.name::jsonb, v.description::jsonb, v.lat, v.lng, v.sports, v.winds, v.months, v.level
from (values
  ('ege', 'alacati', '{"tr": "Alaçatı", "en": "Alaçatı"}',
   '{"tr": "Sığ ve düz su, yazın güçlü kuzey rüzgârı (meltem). Windsurf ve wingfoil için Türkiye''nin en bilinen spotu.", "en": "Shallow flat water and strong summer northerly winds. Turkey''s best-known windsurf and wing spot."}',
   38.2558, 26.3780, array['windsurf', 'wingfoil'], array['N', 'NNE'], array[5, 6, 7, 8, 9, 10], 'all'),
  ('ege', 'cesme-pirlanta', '{"tr": "Çeşme Pırlanta", "en": "Çeşme Pırlanta"}',
   '{"tr": "Geniş plaj ve açık su; kitesurf için popüler.", "en": "Wide beach and open water; popular for kitesurfing."}',
   38.2910, 26.2600, array['kitesurf', 'wingfoil'], array['N', 'NNE'], array[5, 6, 7, 8, 9, 10], 'intermediate'),
  ('ege', 'gokova-akyaka', '{"tr": "Gökova - Akyaka", "en": "Gökova - Akyaka"}',
   '{"tr": "Öğleden sonra düzenli termik rüzgâr, sığ kumsal; kite öğrenmek için ideal.", "en": "Reliable afternoon thermal wind and shallow beach; ideal for learning to kite."}',
   37.0480, 28.3300, array['kitesurf', 'windsurf', 'wingfoil'], array['W', 'WSW'], array[5, 6, 7, 8, 9, 10], 'all'),
  ('ege', 'bodrum-bitez', '{"tr": "Bodrum Bitez", "en": "Bodrum Bitez"}',
   '{"tr": "Korunaklı koy; başlangıç seviyesi windsurf için uygun.", "en": "Sheltered bay; good for beginner windsurfing."}',
   37.0330, 27.3900, array['windsurf', 'wingfoil'], array['N', 'NW'], array[5, 6, 7, 8, 9, 10], 'beginner'),
  ('ege', 'gokceada', '{"tr": "Gökçeada - Aydıncık", "en": "Gökçeada - Aydıncık"}',
   '{"tr": "Güçlü ve istikrarlı rüzgâr, tuz gölü yanında geniş plaj.", "en": "Strong, steady wind and a wide beach by the salt lake."}',
   40.1350, 25.9600, array['kitesurf', 'windsurf'], array['NE', 'N'], array[6, 7, 8, 9], 'intermediate'),
  ('ege', 'bozcaada', '{"tr": "Bozcaada", "en": "Bozcaada"}',
   '{"tr": "Kuzey rüzgârı alan berrak sular.", "en": "Clear water with northerly winds."}',
   39.8250, 26.0500, array['windsurf', 'kitesurf'], array['NE', 'N'], array[6, 7, 8, 9], 'intermediate'),
  ('akdeniz', 'fethiye-calis', '{"tr": "Fethiye Çalış", "en": "Fethiye Çalış"}',
   '{"tr": "Öğleden sonra deniz meltemi; uzun kumsal.", "en": "Afternoon sea breeze; long beach."}',
   36.6600, 29.1000, array['kitesurf', 'windsurf'], array['W', 'SW'], array[5, 6, 7, 8, 9, 10], 'all'),
  ('marmara', 'istanbul-tuzla', '{"tr": "İstanbul Tuzla", "en": "Istanbul Tuzla"}',
   '{"tr": "Şehre yakın windsurf ve wingfoil sahası.", "en": "Windsurf and wing area close to the city."}',
   40.8200, 29.3000, array['windsurf', 'wingfoil'], array['NE'], array[4, 5, 6, 7, 8, 9, 10], 'all'),
  ('karadeniz', 'kilyos', '{"tr": "Kilyos", "en": "Kilyos"}',
   '{"tr": "İstanbul''a en yakın dalga sörfü spotu; sonbahar ve kış en iyi dönem.", "en": "The closest surf spot to Istanbul; autumn and winter are best."}',
   41.2500, 29.0300, array['surf'], array['N', 'NE'], array[1, 2, 3, 9, 10, 11, 12], 'all'),
  ('karadeniz', 'sile', '{"tr": "Şile", "en": "Şile"}',
   '{"tr": "Karadeniz dalgaları, farklı seviyelere uygun plajlar.", "en": "Black Sea waves with beaches for different levels."}',
   41.1800, 29.6100, array['surf', 'kitesurf'], array['N', 'NE'], array[1, 2, 3, 9, 10, 11, 12], 'all'),
  ('karadeniz', 'riva', '{"tr": "Riva", "en": "Riva"}',
   '{"tr": "Nehir ağzına yakın kumsal kırılmalar.", "en": "Beach breaks near the river mouth."}',
   41.2300, 29.2200, array['surf'], array['N', 'NE'], array[1, 2, 3, 10, 11, 12], 'intermediate')
) as v(region, slug, name, description, lat, lng, sports, winds, months, level)
join regions r on r.slug = v.region;

-- Markalar
insert into brands (name) values ('Duotone'), ('Starboard'), ('North'), ('F-One'), ('Severne'), ('NeilPryde'), ('Torq');

-- Örnek okullar (kurgusal)
insert into schools (spot_id, name, slug, description, website, instagram, phone, lat, lng, status)
select s.id, v.name, v.slug, v.description::jsonb, v.website, v.instagram, v.phone, v.lat, v.lng, v.status::school_status
from (values
  ('alacati', 'Meltem Windsurf Okulu', 'meltem-windsurf',
   '{"tr": "Alaçatı''nın sığ sularında, her yaşa windsurf ve wingfoil dersleri. Tüm ekipman sezonluk yenilenir.", "en": "Windsurf and wing lessons for all ages in Alaçatı''s shallow water. Equipment renewed every season."}',
   'https://example.com/meltem', 'meltemwindsurf', '+90 500 000 00 01', 38.2551, 26.3772, 'verified'),
  ('alacati', 'Poyraz Wing & Windsurf', 'poyraz-wing',
   '{"tr": "Wingfoil odaklı küçük gruplar; ileri seviye foil eğitimi.", "en": "Small groups focused on wing foiling; advanced foil coaching."}',
   'https://example.com/poyraz', 'poyrazwing', '+90 500 000 00 02', 38.2570, 26.3795, 'verified'),
  ('gokova-akyaka', 'Akyaka Kite Kampı', 'akyaka-kite',
   '{"tr": "IKO sertifikalı eğitmenlerle telsizli kitesurf dersleri.", "en": "Radio-assisted kite lessons with IKO-certified instructors."}',
   null, 'akyakakite', '+90 500 000 00 03', 37.0475, 28.3290, 'verified'),
  ('kilyos', 'Kuzey Dalga Sörf', 'kuzey-dalga',
   '{"tr": "Kilyos''ta sörf dersleri ve tahta kiralama.", "en": "Surf lessons and board rental in Kilyos."}',
   null, 'kuzeydalga', null, 41.2510, 29.0320, 'unclaimed'),
  ('sile', 'Şile Sörf Evi', 'sile-sorf-evi',
   '{"tr": "Şile''de başlangıç sörf dersleri.", "en": "Beginner surf lessons in Şile."}',
   null, null, null, 41.1790, 29.6090, 'pending')
) as v(spot, name, slug, description, website, instagram, phone, lat, lng, status)
join spots s on s.slug = v.spot;

insert into school_sports (school_id, sport)
select sc.id, v.sport from (values
  ('meltem-windsurf', 'windsurf'), ('meltem-windsurf', 'wingfoil'),
  ('poyraz-wing', 'wingfoil'), ('poyraz-wing', 'windsurf'),
  ('akyaka-kite', 'kitesurf'),
  ('kuzey-dalga', 'surf'), ('sile-sorf-evi', 'surf')
) as v(school, sport) join schools sc on sc.slug = v.school;

insert into school_brands (school_id, brand_id)
select sc.id, b.id from (values
  ('meltem-windsurf', 'Starboard'), ('meltem-windsurf', 'Severne'),
  ('poyraz-wing', 'Duotone'), ('poyraz-wing', 'F-One'),
  ('akyaka-kite', 'North'), ('akyaka-kite', 'Duotone'),
  ('kuzey-dalga', 'Torq')
) as v(school, brand) join schools sc on sc.slug = v.school join brands b on b.name = v.brand;

-- Meltem okuluna özel iptal kuralı (platformdan esnek)
insert into cancellation_policies (school_id, free_cancel_hours, late_cancel_refund_pct, no_show_refund_pct, weather_full_refund)
select id, 12, 50, 0, true from schools where slug = 'meltem-windsurf';

-- Eğitmenler (kurgusal)
insert into instructors (school_id, name, bio, years_experience, languages, sports, accepts_private)
select sc.id, v.name, v.bio::jsonb, v.years, v.langs, v.sports, v.private
from (values
  ('meltem-windsurf', 'Deniz Yılmaz', '{"tr": "Çocuk ve başlangıç grupları konusunda uzman.", "en": "Specialist in kids and beginner groups."}', 8, array['tr', 'en'], array['windsurf'], true),
  ('meltem-windsurf', 'Ece Kaya', '{"tr": "Freestyle windsurf ve wingfoil eğitmeni.", "en": "Freestyle windsurf and wing instructor."}', 5, array['tr', 'en', 'de'], array['windsurf', 'wingfoil'], true),
  ('poyraz-wing', 'Mert Aydın', '{"tr": "Foil teknikleri ve ileri seviye eğitim.", "en": "Foil technique and advanced coaching."}', 6, array['tr', 'en'], array['wingfoil'], true),
  ('akyaka-kite', 'Selin Demir', '{"tr": "Telsizli kite eğitimi, güvenlik odaklı.", "en": "Radio-assisted kite teaching with a focus on safety."}', 7, array['tr', 'en', 'ru'], array['kitesurf'], true),
  ('kuzey-dalga', 'Kaan Öz', '{"tr": "Karadeniz dalgalarında 10 yıl.", "en": "Ten years on Black Sea waves."}', 10, array['tr'], array['surf'], true)
) as v(school, name, bio, years, langs, sports, private)
join schools sc on sc.slug = v.school;

insert into instructor_certifications (instructor_id, issuer, level, sport, verified)
select i.id, v.issuer, v.level, v.sport, true
from (values
  ('Deniz Yılmaz', 'VDWS', 'Instructor', 'windsurf'),
  ('Ece Kaya', 'IWO', 'Level 2', 'windsurf'),
  ('Mert Aydın', 'IWO', 'Wing Level 1', 'wingfoil'),
  ('Selin Demir', 'IKO', 'Level 2 Instructor', 'kitesurf'),
  ('Kaan Öz', 'ISA', 'Level 1', 'surf')
) as v(name, issuer, level, sport)
join instructors i on i.name = v.name;

-- Hizmetler
insert into services (school_id, sport, type, title, description, duration_min, price, currency, max_participants, sort_order)
select sc.id, v.sport, v.type::service_type, v.title::jsonb, v.descr::jsonb, v.dur, v.price, 'TRY', v.maxp, v.ord
from (values
  ('meltem-windsurf', 'windsurf', 'group_lesson', '{"tr": "Başlangıç grup dersi (2 saat)", "en": "Beginner group lesson (2 h)"}', '{"tr": "En fazla 4 kişilik grup, ekipman dahil.", "en": "Max 4 people, equipment included."}', 120, 2500, 4, 1),
  ('meltem-windsurf', 'windsurf', 'private_lesson', '{"tr": "Özel ders (1 saat)", "en": "Private lesson (1 h)"}', '{"tr": "Birebir ders, ekipman dahil.", "en": "One-to-one, equipment included."}', 60, 3000, 1, 2),
  ('meltem-windsurf', 'windsurf', 'rental', '{"tr": "Ekipman kiralama (1 saat)", "en": "Equipment rental (1 h)"}', '{"tr": "Tahta + yelken. Seviyeni okul onaylar.", "en": "Board + sail. The school confirms your level."}', 60, 1200, 1, 3),
  ('poyraz-wing', 'wingfoil', 'private_lesson', '{"tr": "Wingfoil özel ders (1,5 saat)", "en": "Wing foil private lesson (1.5 h)"}', '{}', 90, 4500, 1, 1),
  ('poyraz-wing', 'wingfoil', 'rental', '{"tr": "Wing + foil kiralama (2 saat)", "en": "Wing + foil rental (2 h)"}', '{}', 120, 2200, 1, 2),
  ('akyaka-kite', 'kitesurf', 'package', '{"tr": "Kitesurf başlangıç kursu (9 saat)", "en": "Kitesurf beginner course (9 h)"}', '{"tr": "3 günde 3 x 3 saat.", "en": "3 x 3 hours over 3 days."}', 540, 18000, 2, 1),
  ('akyaka-kite', 'kitesurf', 'private_lesson', '{"tr": "Kite özel ders (2 saat)", "en": "Kite private lesson (2 h)"}', '{}', 120, 5000, 1, 2),
  ('kuzey-dalga', 'surf', 'group_lesson', '{"tr": "Sörf grup dersi (2 saat)", "en": "Surf group lesson (2 h)"}', '{}', 120, 1500, 6, 1)
) as v(school, sport, type, title, descr, dur, price, maxp, ord)
join schools sc on sc.slug = v.school;

-- Kiralama envanteri
insert into rental_items (school_id, sport, category, size, brand_id, quantity)
select sc.id, v.sport, v.category, v.size, b.id, v.qty
from (values
  ('meltem-windsurf', 'windsurf', 'board', '150 L', 'Starboard', 6),
  ('meltem-windsurf', 'windsurf', 'sail', '4.7 m²', 'Severne', 8),
  ('meltem-windsurf', 'windsurf', 'sail', '5.5 m²', 'Severne', 6),
  ('poyraz-wing', 'wingfoil', 'wing', '5 m²', 'Duotone', 5),
  ('poyraz-wing', 'wingfoil', 'foil', '1500 cm²', 'F-One', 4)
) as v(school, sport, category, size, brand, qty)
join schools sc on sc.slug = v.school
join brands b on b.name = v.brand;

-- Önümüzdeki 7 gün için ders slotları (10:00 ve 15:00, Türkiye saati)
insert into availability_slots (school_id, service_id, instructor_id, starts_at, ends_at, capacity)
select sv.school_id, sv.id,
       case when sv.type = 'private_lesson'
            then (select i.id from instructors i where i.school_id = sv.school_id order by i.name limit 1) end,
       (d::date + t)::timestamp at time zone 'Europe/Istanbul',
       (d::date + t)::timestamp at time zone 'Europe/Istanbul' + make_interval(mins => sv.duration_min),
       case when sv.type = 'private_lesson' then 1 else sv.max_participants end
from services sv
join schools sc on sc.id = sv.school_id and sc.status = 'verified'
cross join generate_series(current_date + 1, current_date + 7, interval '1 day') d
cross join (values (time '10:00'), (time '15:00')) as times(t)
where sv.type in ('group_lesson', 'private_lesson');

-- ---------------------------------------------------------------------------
-- Kapak fotoğrafları (Unsplash, ücretsiz lisans). Spotun kendisini göstermezler;
-- yer tutucudur, gerçek spot/okul fotoğraflarıyla değiştirilmeli.
-- ---------------------------------------------------------------------------
update spots s set cover_url = 'https://images.unsplash.com/' || v.photo || '?auto=format&fit=crop&w=1200&q=70',
                   cover_credit = 'Unsplash'
from (values
  ('alacati',        'photo-1662280577406-34bcbc1243e6'),
  ('cesme-pirlanta', 'photo-1758052005560-b0cd06ea63c9'),
  ('gokova-akyaka',  'photo-1666175497584-dab60dcf1419'),
  ('bodrum-bitez',   'photo-1730134427101-ec7982a3d773'),
  ('gokceada',       'photo-1666175497562-ccb66e6c373b'),
  ('bozcaada',       'photo-1562051544-c8a253660284'),
  ('fethiye-calis',  'photo-1713220696229-f9807b406621'),
  ('istanbul-tuzla', 'photo-1666175497565-1c366074f2b2'),
  ('kilyos',         'photo-1551524358-f34c0214781d'),
  ('sile',           'photo-1502933691298-84fc14542831'),
  ('riva',           'photo-1526485856375-9110812fbf35')
) as v(slug, photo)
where s.slug = v.slug;

update schools sc set cover_url = 'https://images.unsplash.com/' || v.photo || '?auto=format&fit=crop&w=1200&q=70',
                      cover_credit = 'Unsplash'
from (values
  ('meltem-windsurf', 'photo-1666175497932-8c88bbad53b1'),
  ('poyraz-wing',     'photo-1712167959870-0bf3d9cae41a'),
  ('akyaka-kite',     'photo-1643004868439-64c7c8696187'),
  ('kuzey-dalga',     'photo-1520443240718-fce21901db79'),
  ('sile-sorf-evi',   'photo-1603904096113-5de1b4529bda')
) as v(slug, photo)
where sc.slug = v.slug;

insert into school_media (school_id, url, sort_order)
select sc.id, 'https://images.unsplash.com/' || v.photo || '?auto=format&fit=crop&w=1200&q=70', v.ord
from (values
  ('meltem-windsurf', 'photo-1666175497932-8c88bbad53b1', 1),
  ('meltem-windsurf', 'photo-1662280577406-34bcbc1243e6', 2),
  ('meltem-windsurf', 'photo-1730134427101-ec7982a3d773', 3),
  ('poyraz-wing',     'photo-1712167959870-0bf3d9cae41a', 1),
  ('poyraz-wing',     'photo-1666175497565-1c366074f2b2', 2),
  ('akyaka-kite',     'photo-1643004868439-64c7c8696187', 1),
  ('akyaka-kite',     'photo-1666175497584-dab60dcf1419', 2)
) as v(slug, photo, ord)
join schools sc on sc.slug = v.slug;
