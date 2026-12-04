import { getLocales } from 'expo-localization';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { fill, localized, messages, type Locale, type LocalizedText, type Messages } from '@wavely/shared';

interface I18n {
  locale: Locale;
  setLocale: (l: Locale) => void;
  m: Messages;
  /** Çok dilli veritabanı alanını oku */
  l: (v: LocalizedText | null | undefined) => string;
  fill: typeof fill;
}

const Ctx = createContext<I18n | null>(null);

function deviceLocale(): Locale {
  return getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(deviceLocale);
  const value = useMemo<I18n>(
    () => ({ locale, setLocale, m: messages[locale], l: (v) => localized(v, locale), fill }),
    [locale],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n, I18nProvider içinde kullanılmalı');
  return v;
}
