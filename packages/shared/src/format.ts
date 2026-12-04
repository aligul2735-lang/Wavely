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

const MONTHS: Record<Locale, string[]> = {
  tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/**
 * Sezon aylarını aralık olarak yazar: [5,6,7,8,9,10] -> "May–Eki", [1,2,3,9,10,11,12] -> "Eyl–Mar".
 * Yıl sonundan başa sarkan sezonları da tek aralık sayar.
 */
export function formatMonths(months: number[], locale: Locale): string {
  const set = new Set(months.filter((m) => m >= 1 && m <= 12));
  if (set.size === 0) return '';
  if (set.size === 12) return locale === 'tr' ? 'Tüm yıl' : 'All year';
  const name = (m: number) => MONTHS[locale][m - 1]!;
  // Sezon dışı bir aydan sonra başlayan ilk ayı bul, oradan dairesel ilerle
  const start = [...set].sort((a, b) => a - b).find((m) => !set.has(m === 1 ? 12 : m - 1))!;
  const ranges: string[] = [];
  for (let i = 0, m = start; i < 12; i++, m = (m % 12) + 1) {
    if (!set.has(m)) continue;
    const prev = m === 1 ? 12 : m - 1;
    if (set.has(prev) && m !== start) continue;
    let end = m;
    while (set.has((end % 12) + 1) && (end % 12) + 1 !== m) end = (end % 12) + 1;
    ranges.push(end === m ? name(m) : `${name(m)}–${name(end)}`);
  }
  return ranges.join(', ');
}
