import { Stack, router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Badge, Body, Card, Chip, H1, QueryState, Row, Screen, Section, Stars } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useSpot } from '@/lib/queries';

const MONTHS_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function SpotScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { m, l, locale } = useI18n();
  const q = useSpot(slug);

  if (!q.data) {
    return (
      <Screen>
        <QueryState isLoading={q.isLoading} error={q.error} onRetry={q.refetch} />
      </Screen>
    );
  }
  const { spot, schools } = q.data;
  const months = locale === 'tr' ? MONTHS_TR : MONTHS_EN;

  return (
    <Screen>
      <Stack.Screen options={{ title: l(spot.name) }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
        <H1>{l(spot.name)}</H1>
        <View style={{ marginTop: 8 }}>
          <Body>{l(spot.description)}</Body>
        </View>

        <View style={{ height: 12 }} />
        <Row wrap gap={6}>
          {spot.sports.map((s) => (
            <Chip key={s} label={m.sport[s]} onPress={() => router.push(`/guide/${s}`)} />
          ))}
        </Row>

        <View style={{ marginTop: 16, gap: 4 }}>
          <Body muted>
            {m.spot.season}: {spot.season_months.map((n) => months[n - 1]).join(', ')}
          </Body>
          <Body muted>
            {m.spot.wind}: {spot.wind_directions.join(', ')} · {m.spot.level}: {m.level[spot.level as keyof typeof m.level]}
          </Body>
        </View>

        <Section title={m.spot.schools}>
          {schools.length === 0 && <Body muted>{m.spot.noSchools}</Body>}
          {schools.map((school) => (
            <Card key={school.id} onPress={() => router.push(`/school/${school.slug}`)}>
              <Row>
                <View style={{ flex: 1 }}>
                  <Body>{school.name}</Body>
                </View>
                <Stars value={Number(school.rating_avg)} count={school.rating_count} />
              </Row>
              <Body muted>{school.school_sports.map((s) => m.sport[s.sport]).join(' · ')}</Body>
              {school.status === 'unclaimed' && <Badge label={m.school.unclaimed} />}
            </Card>
          ))}
        </Section>
      </ScrollView>
    </Screen>
  );
}
