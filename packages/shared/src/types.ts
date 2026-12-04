// Veritabanı enum'larının TypeScript karşılıkları.
// `pnpm db:types` ile üretilen database.types.ts geldiğinde bunlar oradan da türetilebilir.

export const LOCALES = ['tr', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const SPORTS = ['windsurf', 'kitesurf', 'wingfoil', 'surf'] as const;
export type Sport = (typeof SPORTS)[number];

export const SERVICE_TYPES = ['group_lesson', 'private_lesson', 'rental', 'package'] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export type BookingMode = 'instant' | 'request';

export const BOOKING_STATUSES = [
  'requested',
  'alternative_proposed',
  'confirmed',
  'declined',
  'expired',
  'cancelled_by_user',
  'cancelled_by_school',
  'cancelled_weather',
  'completed',
  'no_show',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export type SchoolStatus = 'unclaimed' | 'pending' | 'verified' | 'suspended';

export type Currency = 'TRY' | 'EUR' | 'USD';

/** Çok dilli metin alanı: {"tr": "...", "en": "..."} */
export type LocalizedText = Partial<Record<Locale, string>>;
