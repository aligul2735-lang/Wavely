import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatMonths, formatPrice } from '@wavely/shared';
import {
  Card, Chip, Cover, EmptyState, Icon, IconButton, InfoTile, Pill, QueryState, Row, Screen, Section, SportIcon, Stars, T, colors,
} from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useSpot, type SchoolListItem } from '@/lib/queries';
import { radius, space } from '@/theme';

export default function SpotScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { m, l, locale, fill } = useI18n();
  const insets = useSafeAreaInsets();
  const q = useSpot(slug);

  const header = (
    <Stack.Screen
      options={{
        headerTransparent: true,
        title: '',
        headerLeft: () => <IconButton icon="chevron-back" tone="glass" label={m.common.back} onPress={() => router.back()} />,
      }}
    />
  );

  if (!q.data) {
    return (
      <Screen>
        {header}
        <QueryState isLoading={q.isLoading} error={q.error} onRetry={q.refetch} />
      </Screen>
    );
  }
  const { spot, schools } = q.data;

  return (
    <Screen>
      {header}
      <ScrollView contentContainerStyle={{ paddingBottom: space.xxxl + insets.bottom }}>
        <Cover uri={spot.cover_url} sport={spot.sports[0]} style={[st.hero, { paddingTop: insets.top }]}>
          <View style={st.heroText}>
            <T v="micro" color="rgba(255,255,255,0.85)">{l(spot.region.name).toLocaleUpperCase('tr')}</T>
            <T v="display" color={colors.surface}>{l(spot.name)}</T>
            {spot.cover_credit && (
              <T v="caption" color="rgba(255,255,255,0.6)">{fill(m.common.photoCredit, { credit: spot.cover_credit })}</T>
            )}
          </View>
        </Cover>

        <View style={st.body}>
          <T color={colors.inkSoft}>{l(spot.description)}</T>

          <Row gap={space.sm} style={{ marginTop: space.xl }}>
            <InfoTile icon="calendar-outline" label={m.spot.season} value={formatMonths(spot.season_months, locale)} />
            <InfoTile icon="navigate-outline" label={m.spot.wind} value={spot.wind_directions.join(' · ') || '—'} />
            <InfoTile icon="trending-up-outline" label={m.spot.level} value={m.level[spot.level as keyof typeof m.level]} />
          </Row>

          <Section title={m.spot.sports}>
            <Row wrap gap={space.sm}>
              {spot.sports.map((s) => (
                <Chip key={s} sport={s} label={m.sport[s]} onPress={() => router.push(`/guide/${s}`)} />
              ))}
            </Row>
            <Pressable onPress={() => router.push(`/guide/${spot.sports[0]}`)}>
              <Row gap={6}>
                <Icon name="book-outline" size={16} color={colors.sea} />
                <T v="bodyStrong" color={colors.sea}>{m.spot.guideCta}</T>
                <Icon name="chevron-forward" size={16} color={colors.sea} />
              </Row>
            </Pressable>
          </Section>

          <Section title={`${m.spot.schools} (${schools.length})`}>
            {schools.length === 0 && <EmptyState icon="school-outline" title={m.spot.noSchools} />}
            {schools.map((school) => (
              <SchoolCard key={school.id} school={school} />
            ))}
          </Section>
        </View>
      </ScrollView>
    </Screen>
  );

}

function SchoolCard({ school }: { school: SchoolListItem }) {
const { m, locale, fill } = useI18n();
  const prices = school.services.map((s) => Number(s.price)).filter((p) => p > 0);
  const from = prices.length ? Math.min(...prices) : null;
  const currency = school.services[0]?.currency ?? 'TRY';
  const hasInstant = school.services.some((s) => s.booking_mode === 'instant');
  const sports = school.school_sports.map((s) => s.sport);
  return (
    <Card padded={false} onPress={() => router.push(`/school/${school.slug}`)}>
      <Row gap={0} style={{ alignItems: 'stretch' }}>
        <Cover uri={school.cover_url} sport={sports[0]} overlay={false} style={st.thumb} />
        <View style={st.schoolInfo}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>{school.name}</T>
            <Stars value={Number(school.rating_avg)} count={school.rating_count} />
          </Row>
          <Row gap={6}>
            {sports.map((s) => <SportIcon key={s} sport={s} size={16} color={colors.muted} />)}
            <T v="caption" color={colors.muted} numberOfLines={1}>{sports.map((s) => m.sport[s]).join(', ')}</T>
          </Row>
          <Row gap={space.sm} wrap>
            {school.status === 'unclaimed' ? (
              <Pill label={m.school.notBookable} tone="neutral" icon="information-circle-outline" />
            ) : hasInstant ? (
              <Pill label={m.school.instant} tone="good" icon="flash" />
            ) : null}
            {from !== null && school.status === 'verified' && (
              <T v="caption" color={colors.ink} style={{ fontWeight: '700' }}>
                {fill(m.common.fromPrice, { price: formatPrice(from, currency, locale) })}
              </T>
            )}
          </Row>
        </View>
      </Row>
    </Card>
  );
}

const st = StyleSheet.create({
  hero: { height: 340, justifyContent: 'flex-end' },
  heroText: { padding: space.xl, gap: 2 },
  body: { padding: space.xl },
  thumb: { width: 104, minHeight: 112, borderTopLeftRadius: radius.lg, borderBottomLeftRadius: radius.lg },
  schoolInfo: { flex: 1, padding: space.md, gap: 6, justifyContent: 'center' },
});
