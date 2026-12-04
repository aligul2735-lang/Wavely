import type { Currency, Locale } from './types';

const intlLocale: Record<Locale, string> = { tr: 'tr-TR', en: 'en-GB' };

export function formatPrice(amount: number, currency: Currency, locale: Locale): string {
  return new Intl.NumberFormat(intlLocale[locale], {
    style: 'currency',
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatDuration(minutes: number, locale: Locale): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === 'en') return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
  return [h ? `${h} saat` : '', m ? `${m} dk` : ''].filter(Boolean).join(' ');
}

/** Okulun saat diliminde tarih + saat (ör. "12 Haz Cum 10:00") */
export function formatSlot(date: Date, locale: Locale, timeZone = 'Europe/Istanbul'): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(date);
}
