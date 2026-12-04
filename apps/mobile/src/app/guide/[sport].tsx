import { Stack, router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Sport } from '@wavely/shared';
import { Card, Cover, Icon, IconButton, QueryState, Row, Screen, Section, SportIcon, T, colors, type IconName } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useSportGuide } from '@/lib/queries';
import { space } from '@/theme';

export default function GuideScreen() {
  const { sport } = useLocalSearchParams<{ sport: Sport }>();
  const { m, l, locale, fill } = useI18n();
  const insets = useSafeAreaInsets();
  const q = useSportGuide(sport);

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
  const guide = q.data.beginner_guide[locale] ?? q.data.beginner_guide.tr;
  const title = fill(m.guide.title, { sport: l(q.data.name) });

  return (
    <Screen>
      {header}
      <ScrollView contentContainerStyle={{ paddingBottom: space.xxxl + insets.bottom }}>
        <Cover sport={sport} style={[st.hero, { paddingTop: insets.top }]}>
          <View style={{ padding: space.xl, gap: space.sm }}>
            <SportIcon sport={sport} size={36} color={colors.surface} />
            <T v="display" color={colors.surface}>{title}</T>
          </View>
        </Cover>

        {guide && (
          <View style={{ padding: space.xl }}>
            <T color={colors.inkSoft} style={{ fontSize: 16, lineHeight: 24 }}>{guide.intro}</T>

            <Card style={{ marginTop: space.xl, backgroundColor: colors.seaSoft }}>
              <Row gap={space.md} style={{ alignItems: 'flex-start' }}>
                <Icon name="school-outline" size={22} color={colors.sea} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T v="bodyStrong">{m.guide.lessons}</T>
                  <T color={colors.inkSoft}>{guide.lessons}</T>
                </View>
              </Row>
            </Card>

            <Checklist title={m.guide.bring} icon="bag-handle-outline" items={guide.bring} />
            <Checklist title={m.guide.provided} icon="checkmark-circle" items={guide.provided} tone={colors.good} />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

function Checklist({ title, icon, items, tone = colors.sea }: { title: string; icon: IconName; items: string[]; tone?: string }) {
  return (
    <Section title={title}>
      <Card style={{ gap: space.md }}>
        {items.map((x) => (
          <Row key={x} gap={space.md}>
            <Icon name={icon} size={18} color={tone} />
            <T style={{ flex: 1 }}>{x}</T>
          </Row>
        ))}
      </Card>
    </Section>
  );
}

const st = StyleSheet.create({
  hero: { height: 260, justifyContent: 'flex-end' },
});
