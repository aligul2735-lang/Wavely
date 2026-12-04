import type { Locale, LocalizedText } from './types';

/**
 * Çok dilli bir alandan istenen dili okur; yoksa Türkçe'ye, o da yoksa ilk dolu değere düşer.
 */
export function localized(value: LocalizedText | null | undefined, locale: Locale): string {
  if (!value) return '';
  return value[locale] || value.tr || Object.values(value).find((v) => !!v) || '';
}
