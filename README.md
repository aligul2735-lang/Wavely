# Wavely

Türkiye'deki windsurf, kitesurf, wingfoil ve dalga sörfü okullarını tek uygulamada toplayan pazar yeri.
Ürün kararları: [docs/prd.md](docs/prd.md) · Claude Code için kurallar: [CLAUDE.md](CLAUDE.md)

## Durum (4 Aralık 2026)

| Parça | Durum |
| --- | --- |
| Veritabanı şeması, RLS, rezervasyon fonksiyonları | Hazır, 63 SQL testi geçiyor |
| Örnek veri (11 spot, 5 kurgusal okul, eğitmen, hizmet, slot) | Hazır |
| Ortak paket (iptal/iade kuralları, zod şemaları, TR/EN metinler) | Hazır, testler geçiyor |
| Mobil: keşfet, spot, okul, eğitmen, rehber, rezervasyon, rezervasyonlarım, giriş | Kod yazıldı, cihazda henüz denenmedi |
| Web: ana sayfa, spot ve okul sayfaları | İskelet; okul paneli Faz 3 |
| Google/Apple girişi, push/SMS bildirimleri, harita | Sıradaki adımlar |

## Kurulum

Gerekenler: Node 22, pnpm 10, Docker (Supabase yereli için), Supabase CLI, telefonda Expo Go veya simülatör.

```bash
pnpm install

# Mobil bağımlılıkları kurulu Expo SDK sürümüne hizala (ilk kurulumda bir kez)
cd apps/mobile && npx expo install --fix && cd ../..

# Yerel Supabase: Postgres + Auth + API
pnpm db:start          # çıktıdaki API URL ve anon key'i not et
pnpm db:reset          # migration'lar + seed

cp .env.example apps/mobile/.env   # EXPO_PUBLIC_* değerlerini doldur
cp .env.example apps/web/.env.local # NEXT_PUBLIC_* değerlerini doldur

pnpm dev:mobile        # QR kodu Expo Go ile okut
pnpm dev:web           # http://localhost:3000
```

Telefonda gerçek cihazdan denerken `EXPO_PUBLIC_SUPABASE_URL` içinde `127.0.0.1` yerine bilgisayarın yerel ağ IP'sini yaz.

Giriş, e-posta ile gelen 6 haneli kodla yapılır. **Yerelde e-postalar gerçek posta kutusuna gitmez**: bilgisayarda
`http://127.0.0.1:54324` adresindeki Mailpit'e düşer. Kod şablonu `supabase/templates/otp.html`; `config.toml`
değiştiğinde `pnpm exec supabase stop` ve `pnpm db:start` gerekir. Yayında gerçek e-posta için Supabase'e bir SMTP
sağlayıcısı (ör. Resend) bağlanmalı.

Spot ve okul fotoğrafları şimdilik Unsplash'ten yer tutuculardır (spotun kendisini göstermez); gerçek fotoğraflarla
`spots.cover_url` / `schools.cover_url` güncellenmeli.

## Testler

```bash
pnpm --filter @wavely/shared test   # iş kuralları
pnpm db:reset && pnpm db:test       # SQL testleri, Supabase yereline karşı
```

Docker olmadan, düz bir Postgres 15+ ile de çalışır (Supabase ortamını taklit eden küçük bir katman yükler):

```bash
WAVELY_FRESH_DB=1 DATABASE_URL=postgresql://postgres:postgres@localhost:5432/wavely_test pnpm db:test
```

## Mimari notlar

- Rezervasyonlar yalnızca SQL fonksiyonlarıyla değişir: `create_booking`, `respond_to_booking`, `respond_to_alternative`,
  `cancel_booking`, `complete_booking`, `expire_stale_bookings`. Kapasite kontrolü satır kilidiyle yapılır, çift rezervasyon olmaz.
- Dersler (özel/grup) anında onaylanır; kiralama ve paketler talep usulüdür. Bu kural `services.booking_mode` üretilmiş sütunuyla veritabanında zorunludur.
- İptal: platform varsayılanı (24 saat ücretsiz, sonra %50, gelmemede 0) + okulun kendi kuralı (ücretsiz iptal en fazla 72 saat).
  Rezervasyon anındaki kural `bookings.cancellation_snapshot`'a kopyalanır.
- Eğitmenlerin hesabı yok; profilleri okul personeli yönetir. Sertifika doğrulamasını yalnızca admin yapar.
- Her durum değişikliği `booking_events`'e, okul ve kullanıcı bildirimleri `notifications` tablosuna yazılır.
  Push/SMS gönderimi, bu tabloyu dinleyen bir Edge Function ile eklenecek (Faz 2).
- `20261204120300_postgis_search.sql`: `nearby_spots()` yakınımdakiler araması (Supabase'de PostGIS hazır gelir).
- `20261204120400_cron.sql`: yanıtsız talepleri 5 dakikada bir düşüren pg_cron işi.
