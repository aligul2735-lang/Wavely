import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useI18n } from '@/lib/i18n';

export const colors = {
  sea: '#0B6E99',
  seaDark: '#08506F',
  sand: '#F6F1E7',
  ink: '#14212B',
  muted: '#5B6B76',
  line: '#E3E8EC',
  white: '#FFFFFF',
  good: '#1E8E5A',
  warn: '#B7791F',
  bad: '#C0392B',
};

export function Screen({ children }: { children: ReactNode }) {
  return <View style={s.screen}>{children}</View>;
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={s.h1}>{children}</Text>;
}

export function H2({ children }: { children: ReactNode }) {
  return <Text style={s.h2}>{children}</Text>;
}

export function Body({ children, muted, onPress }: { children: ReactNode; muted?: boolean; onPress?: () => void }) {
  return (
    <Text onPress={onPress} style={[s.body, muted && { color: colors.muted }, onPress && { color: colors.sea }]}>
      {children}
    </Text>
  );
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: ViewStyle }) {
  if (!onPress) return <View style={[s.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { opacity: 0.8 }]}>
      {children}
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && s.chipActive]} accessibilityRole="button" accessibilityState={{ selected: !!active }}>
      <Text style={[s.chipText, active && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, disabled, variant = 'primary', loading }: {
  label: string; onPress: () => void; disabled?: boolean; variant?: 'primary' | 'secondary' | 'danger'; loading?: boolean;
}) {
  const bg = variant === 'primary' ? colors.sea : variant === 'danger' ? colors.bad : colors.white;
  const fg = variant === 'secondary' ? colors.sea : colors.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [s.button, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, variant === 'secondary' && s.buttonOutline]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.buttonText, { color: fg }]}>{label}</Text>}
    </Pressable>
  );
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'good' | 'warn' | 'bad' }) {
  const c = { neutral: colors.muted, good: colors.good, warn: colors.warn, bad: colors.bad }[tone];
  return (
    <View style={[s.badge, { borderColor: c }]}>
      <Text style={[s.badgeText, { color: c }]}>{label}</Text>
    </View>
  );
}

export function Row({ children, gap = 8, wrap }: { children: ReactNode; gap?: number; wrap?: boolean }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap' }}>{children}</View>;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: 24, gap: 10 }}>
      <H2>{title}</H2>
      {children}
    </View>
  );
}

/** Yükleniyor / hata durumlarını tek yerden göster */
export function QueryState({ isLoading, error, onRetry }: { isLoading: boolean; error: unknown; onRetry: () => void }) {
  const { m } = useI18n();
  if (isLoading) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={colors.sea} />
      </View>
    );
  }
  if (error) {
    return (
      <View style={[s.center, { gap: 12 }]}>
        <Body muted>{m.common.error}</Body>
        <Button label={m.common.retry} onPress={onRetry} variant="secondary" />
      </View>
    );
  }
  return null;
}

export function Stars({ value, count }: { value: number; count: number }) {
  if (!count) return null;
  return <Text style={s.stars}>★ {value.toFixed(1)} <Text style={{ color: colors.muted }}>({count})</Text></Text>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sand },
  h1: { fontSize: 26, fontWeight: '700', color: colors.ink },
  h2: { fontSize: 18, fontWeight: '700', color: colors.ink },
  body: { fontSize: 15, lineHeight: 22, color: colors.ink },
  card: { backgroundColor: colors.white, borderRadius: 14, padding: 16, gap: 6, borderWidth: 1, borderColor: colors.line },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  chipActive: { backgroundColor: colors.sea, borderColor: colors.sea },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  button: { height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  buttonOutline: { borderWidth: 1.5, borderColor: colors.sea },
  buttonText: { fontSize: 16, fontWeight: '700' },
  badge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  stars: { fontSize: 14, fontWeight: '600', color: colors.ink },
});
