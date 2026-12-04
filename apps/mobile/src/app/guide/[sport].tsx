import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Body, H1, QueryState, Screen, Section } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useSportGuide } from '@/lib/queries';

export default function GuideScreen() {
  const { sport } = useLocalSearchParams<{ sport: string }>();
  const { m, l, locale, fill } = useI18n();
  const q = useSportGuide(sport);

  if (!q.data) {
    return (
      <Screen>
        <QueryState isLoading={q.isLoading} error={q.error} onRetry={q.refetch} />
      </Screen>
    );
  }
  const guide = q.data.beginner_guide[locale] ?? q.data.beginner_guide.tr;
  const title = fill(m.guide.title, { sport: l(q.data.name) });

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
        <H1>{title}</H1>
        {guide && (
          <>
            <View style={{ marginTop: 12 }}>
              <Body>{guide.intro}</Body>
            </View>
            <Section title={m.guide.lessons}>
              <Body>{guide.lessons}</Body>
            </Section>
            <Section title={m.guide.bring}>
              {guide.bring.map((x) => <Body key={x}>• {x}</Body>)}
            </Section>
            <Section title={m.guide.provided}>
              {guide.provided.map((x) => <Body key={x}>• {x}</Body>)}
            </Section>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
