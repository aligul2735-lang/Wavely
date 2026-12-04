import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPORTS, type Sport } from '@wavely/shared';
import { Body, Card, Chip, H1, H2, QueryState, Screen, colors } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useSpots, type SpotListItem } from '@/lib/queries';

export default function Explore() {
  const { m, l, fill } = useI18n();
  const [sport, setSport] = useState<Sport | undefined>();
  const spots = useSpots(sport);

  // Spotları bölgelere göre grupla
  const sections = useMemo(() => {
    const byRegion = new Map<string, { title: string; order: number; data: SpotListItem[] }>();
    for (const spot of spots.data ?? []) {
      const key = spot.region.slug;
      if (!byRegion.has(key)) byRegion.set(key, { title: l(spot.region.name), order: spot.region.sort_order, data: [] });
      byRegion.get(key)!.data.push(spot);
    }
    return [...byRegion.values()].sort((a, b) => a.order - b.order);
  }, [spots.data, l]);

  return (
    <Screen>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 14 }}>
          <H1>{m.explore.title}</H1>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Chip label={m.explore.allSports} active={!sport} onPress={() => setSport(undefined)} />
            {SPORTS.map((s) => (
              <Chip key={s} label={m.sport[s]} active={sport === s} onPress={() => setSport(s)} />
            ))}
          </ScrollView>
        </View>

        {spots.isLoading || spots.error ? (
          <QueryState isLoading={spots.isLoading} error={spots.error} onRetry={spots.refetch} />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(s) => s.id}
            contentContainerStyle={{ padding: 20, paddingTop: 4 }}
            stickySectionHeadersEnabled={false}
            ListEmptyComponent={<Body muted>{m.explore.noSpots}</Body>}
            renderSectionHeader={({ section }) => (
              <View style={{ marginTop: 12, marginBottom: 2 }}>
                <H2>{section.title}</H2>
              </View>
            )}
            renderItem={({ item }) => (
              <Card onPress={() => router.push(`/spot/${item.slug}`)}>
                <H2>{l(item.name)}</H2>
                <Body muted>
                  {item.sports.map((s) => m.sport[s]).join(' · ')}
                  {'  ·  '}
                  {fill(m.explore.schoolsCount, { count: item.schools[0]?.count ?? 0 })}
                </Body>
              </Card>
            )}
            refreshing={spots.isRefetching}
            onRefresh={spots.refetch}
            ItemSeparatorComponent={() => <View style={{ height: 10, backgroundColor: colors.sand }} />}
          />
        )}
      </SafeAreaView>
    </Screen>
  );
}
