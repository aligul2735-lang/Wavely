// Wavely tasarım dili: Ege mavisi + sıcak kum. Tüm ekranlar bu değerleri kullanır.

export const colors = {
  sea: '#0A6C96',
  seaDeep: '#06324A',
  seaSoft: '#E3F1F7',
  sand: '#F7F3EC',
  surface: '#FFFFFF',
  ink: '#10202B',
  inkSoft: '#3A4A55',
  muted: '#6B7B86',
  line: '#E6E1D8',
  coral: '#F26B4F', // vurgu: anında onay, önemli aksiyon
  good: '#1C8C5E',
  goodSoft: '#E4F4EC',
  warn: '#B7741A',
  warnSoft: '#FBF0DF',
  bad: '#C0392B',
  badSoft: '#FBE7E4',
  overlay: 'rgba(6, 26, 38, 0.72)',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

export const type = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: '800' as const, letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.3 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '600' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '700' as const, letterSpacing: 0.4 },
} as const;

export const shadow = {
  card: {
    shadowColor: '#0B2533',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
} as const;
