# Wavely

Türkiye'deki windsurf, kitesurf, wingfoil ve dalga sörfü okulları için pazar yeri.
Kullanıcı spot seçer, okul ve eğitmen bulur; ders ve ekipman kiralama rezervasyonu yapar.
Ürün dokümanı: docs/prd.md · Veritabanı: docs/database.md

## Stack
- apps/mobile: Expo + Expo Router + TanStack Query + Supabase JS (iOS + Android)
- apps/web: Next.js App Router (herkese açık site, okul paneli, admin paneli)
- packages/shared: zod şemaları, iş kuralları (iptal/iade), i18n metinleri (tr, en), DB tipleri
- supabase/: Postgres + RLS, migration'lar, seed, SQL testleri
- pnpm + Turborepo, TypeScript strict

## Ürün kuralları (değiştirmeden önce sor)
- Anında onay: yalnızca özel ders ve grup dersi. Kiralama her zaman talep (request) usulü.
- İptal politikası: platform varsayılanı (school_id IS NULL) + okulun kendi kuralı. Ücretsiz iptal süresi en fazla 72 saat.
  Rezervasyon anındaki kural bookings.cancellation_snapshot alanına kopyalanır.
- Eğitmenlerin kendi hesabı yok; instructors tablosunu yalnızca okul personeli (owner/manager) yönetir.
- Sahiplenilmemiş (unclaimed) okullar listelenir ama rezervasyon almaz.
- MVP'de ödeme okulda yapılır (payment_status = 'pay_at_school').

## Kodlama kuralları
- Şema değişikliği yalnızca supabase/migrations altında yeni dosya ile; eski migration'ı düzenleme.
- Migration sonrası: `pnpm db:types` ve `pnpm db:test`.
- Rezervasyon durumu yalnızca SQL fonksiyonlarıyla değişir: create_booking, respond_to_booking,
  cancel_booking, complete_booking. İstemci bookings tablosuna doğrudan yazamaz.
- Her yeni tabloya RLS açılır ve supabase/tests altına test eklenir.
- Kullanıcıya görünen her metin packages/shared/src/i18n içinde (tr ve en birlikte).
- Çok dilli içerik alanları jsonb: {"tr": "...", "en": "..."}; okumak için shared'daki `t()` yardımcısı.
- Formlar ve API girdileri packages/shared/src/schemas içindeki zod şemalarıyla doğrulanır.

## Komutlar
- `pnpm install`
- `pnpm db:start` / `pnpm db:reset` (migration + seed)
- `pnpm dev:mobile` · `pnpm dev:web`
- `pnpm test` (shared iş kuralları) · `pnpm db:test` (SQL testleri, Docker'sız yerel Postgres de olur)
