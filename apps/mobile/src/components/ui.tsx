import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Sport } from '@wavely/shared';
import { useI18n } from '@/lib/i18n';
import { colors, radius, shadow, space, type } from '@/theme';

export { colors };

// ---------------------------------------------------------------------------
// Metin
// ---------------------------------------------------------------------------
type TextVariant = keyof typeof type;

export function T({
  children, v = 'body', color = colors.ink, style, numberOfLines, onPress,
}: {
  children: ReactNode; v?: TextVariant; color?: string; style?: StyleProp<TextStyle>; numberOfLines?: number; onPress?: () => void;
}) {
  return (
    <Text onPress={onPress} numberOfLines={numberOfLines} style={[type[v], { color }, style]}>
      {children}
    </Text>
  );
}

// Eski ekranlarla uyum için kısa adlar
export const H1 = ({ children }: { children: ReactNode }) => <T v="title">{children}</T>;
export const H2 = ({ children }: { children: ReactNode }) => <T v="heading">{children}</T>;
export const Body = ({ children, muted, onPress }: { children: ReactNode; muted?: boolean; onPress?: () => void }) => (
  <T color={onPress ? colors.sea : muted ? colors.muted : colors.ink} onPress={onPress}>{children}</T>
);

// ---------------------------------------------------------------------------
// İkonlar
// ---------------------------------------------------------------------------
export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 18, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

const SPORT_ICON: Record<Sport, ComponentProps<typeof MaterialIcons>['name']> = {
  windsurf: 'sailing',
  kitesurf: 'kitesurfing',
  wingfoil: 'paragliding',
  surf: 'surfing',
};

export function SportIcon({ sport, size = 18, color = colors.ink }: { sport: Sport; size?: number; color?: string }) {
  return <MaterialIcons name={SPORT_ICON[sport]} size={size} color={color} />;
}

// ---------------------------------------------------------------------------
// Yerleşim
// ---------------------------------------------------------------------------
export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flex: 1, backgroundColor: colors.sand }, style]}>{children}</View>;
}

export function Row({ children, gap = space.sm, wrap, style }: { children: ReactNode; gap?: number; wrap?: boolean; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ marginTop: space.xxl, gap: space.md }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="heading">{title}</T>
        {action}
      </Row>
      {children}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: space.lg }} />;
}

// ---------------------------------------------------------------------------
// Kart, buton, çip, rozet
// ---------------------------------------------------------------------------
export function Card({ children, onPress, style, padded = true }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  const base = [s.card, padded && { padding: space.lg }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [...base, pressed && { transform: [{ scale: 0.985 }], opacity: 0.95 }]}>
      {children}
    </Pressable>
  );
}

export function Button({
  label, onPress, disabled, variant = 'primary', loading, icon, size = 'lg', style,
}: {
  label: string; onPress: () => void; disabled?: boolean; variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean; icon?: IconName; size?: 'md' | 'lg'; style?: StyleProp<ViewStyle>;
}) {
  const bg = { primary: colors.sea, secondary: colors.surface, ghost: 'transparent', danger: colors.surface }[variant];
  const fg = { primary: colors.surface, secondary: colors.sea, ghost: colors.sea, danger: colors.bad }[variant];
  const border = variant === 'secondary' ? colors.line : variant === 'danger' ? colors.badSoft : 'transparent';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading) }}
      style={({ pressed }) => [
        s.button,
        { height: size === 'lg' ? 52 : 42, backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Row gap={space.sm}>
          {icon && <Icon name={icon} color={fg} size={18} />}
          <T v="bodyStrong" color={fg} style={{ fontSize: size === 'lg' ? 16 : 15 }}>{label}</T>
        </Row>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, tone = 'light' }: { icon: IconName; onPress: () => void; label: string; tone?: 'light' | 'glass' }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [s.iconButton, tone === 'glass' && s.iconButtonGlass, pressed && { opacity: 0.7 }]}
    >
      <Icon name={icon} size={20} color={tone === 'glass' ? colors.surface : colors.sea} />
    </Pressable>
  );
}

export function Chip({ label, active, onPress, icon, sport }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName; sport?: Sport }) {
  const fg = active ? colors.surface : colors.ink;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [s.chip, active && s.chipActive, pressed && { opacity: 0.8 }]}
    >
      {sport && <SportIcon sport={sport} size={16} color={fg} />}
      {icon && <Icon name={icon} size={15} color={fg} />}
      <T v="caption" color={fg} style={{ fontWeight: '600' }}>{label}</T>
    </Pressable>
  );
}

const PILL_TONES = {
  neutral: { fg: colors.inkSoft, bg: '#EFEBE3' },
  sea: { fg: colors.sea, bg: colors.seaSoft },
  good: { fg: colors.good, bg: colors.goodSoft },
  warn: { fg: colors.warn, bg: colors.warnSoft },
  bad: { fg: colors.bad, bg: colors.badSoft },
  glass: { fg: colors.surface, bg: 'rgba(255,255,255,0.22)' },
};
export type PillTone = keyof typeof PILL_TONES;

export function Pill({ label, tone = 'neutral', icon }: { label: string; tone?: PillTone; icon?: IconName }) {
  const t = PILL_TONES[tone];
  return (
    <View style={[s.pill, { backgroundColor: t.bg }]}>
      {icon && <Icon name={icon} size={12} color={t.fg} />}
      <T v="micro" color={t.fg}>{label}</T>
    </View>
  );
}
export const Badge = ({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'good' | 'warn' | 'bad' }) => <Pill label={label} tone={tone} />;

/** İkon + kısa bilgi (sezon, rüzgâr, seviye...) */
export function InfoTile({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={s.infoTile}>
      <Icon name={icon} size={18} color={colors.sea} />
      <T v="micro" color={colors.muted} style={{ marginTop: space.sm }}>{label.toUpperCase()}</T>
      <T v="bodyStrong" numberOfLines={2}>{value}</T>
    </View>
  );
}

export function Stars({ value, count, light }: { value: number; count: number; light?: boolean }) {
  if (!count) return null;
  return (
    <Row gap={4}>
      <Icon name="star" size={13} color="#F5B301" />
      <T v="caption" color={light ? colors.surface : colors.ink} style={{ fontWeight: '700' }}>{value.toFixed(1)}</T>
      <T v="caption" color={light ? 'rgba(255,255,255,0.8)' : colors.muted}>({count})</T>
    </Row>
  );
}

export function Avatar({ name, uri, size = 56 }: { name: string; uri?: string | null; size?: number }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.seaSoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" />
      ) : (
        <T v="bodyStrong" color={colors.sea} style={{ fontSize: size * 0.36 }}>{initials}</T>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Fotoğraf: yüklenemezse deniz renginde bir zemin + spor ikonu görünür
// ---------------------------------------------------------------------------
export function Cover({
  uri, sport, style, children, overlay = true,
}: {
  uri?: string | null; sport?: Sport; style?: StyleProp<ViewStyle>; children?: ReactNode; overlay?: boolean;
}) {
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: colors.seaDeep }, style]}>
      <LinearGradient colors={[colors.sea, colors.seaDeep]} style={StyleSheet.absoluteFill} />
      {sport && (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <SportIcon sport={sport} size={56} color="rgba(255,255,255,0.18)" />
        </View>
      )}
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} /> : null}
      {overlay && (
        <LinearGradient
          colors={['rgba(6,26,38,0)', 'rgba(6,26,38,0.15)', colors.overlay]}
          locations={[0, 0.45, 1]}
          style={StyleSheet.absoluteFill}
        />
      )}
      {children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Durumlar: iskelet, boş, hata
// ---------------------------------------------------------------------------
export function Skeleton({ height, style }: { height: number; style?: StyleProp<ViewStyle> }) {
  const opacity = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[{ height, borderRadius: radius.lg, backgroundColor: '#E9E3D8', opacity }, style]} />;
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}>
        <Icon name={icon} size={28} color={colors.sea} />
      </View>
      <T v="heading" style={{ textAlign: 'center' }}>{title}</T>
      {body && <T color={colors.muted} style={{ textAlign: 'center' }}>{body}</T>}
      {action}
    </View>
  );
}

/** Yükleniyor / hata durumlarını tek yerden göster */
export function QueryState({ isLoading, error, onRetry }: { isLoading: boolean; error: unknown; onRetry: () => void }) {
  const { m } = useI18n();
  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl }}>
        <ActivityIndicator color={colors.sea} />
      </View>
    );
  }
  if (error) {
    return (
      <EmptyState
        icon="cloud-offline-outline"
        title={m.common.error}
        action={<Button label={m.common.retry} onPress={onRetry} variant="secondary" icon="refresh" />}
      />
    );
  }
  return null;
}

/** Ekranın altına yapışan aksiyon çubuğu (toplam fiyat + buton) */
export function StickyFooter({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, space.md) }]}>{children}</View>;
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, ...shadow.card },
  button: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl, borderWidth: 1 },
  iconButton: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line,
  },
  iconButtonGlass: { backgroundColor: 'rgba(6,26,38,0.45)', borderColor: 'transparent' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 38, borderRadius: radius.pill,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line,
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  infoTile: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, borderWidth: 1, borderColor: colors.line },
  empty: { alignItems: 'center', gap: space.md, padding: space.xxl, marginTop: space.xxxl },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.seaSoft, alignItems: 'center', justifyContent: 'center' },
  footer: {
    position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.xl, paddingTop: space.md,
    backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line,
    flexDirection: 'row', alignItems: 'center', gap: space.lg,
  },
});
