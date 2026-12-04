import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPORTS, type Sport } from '@wavely/shared';
import { Chip, Cover, EmptyState, Icon, IconButton, Pill, QueryState, Row, Screen, Skeleton, SportIcon, T, colors } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useSpots, type SpotListItem } from '@/lib/queries';
import { radius, space } from '@/theme';

export default function Explore() {
  const { m, l, fill } = useI18n();
  const [sport, setSport] = useState<Sport | undefined>();
  const [query, setQuery] = useState('');
  const spots = useSpots(sport);

  // Arama + bölgelere göre gruplama
  const sections = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    const match = (spot: SpotListItem) =>
      !q ||
      [spot.name.tr, spot.name.en, spot.region.name.tr, spot.region.name.en]
        .some((v) => v?.toLocaleLowerCase('tr').includes(q));
    const byRegion = new Map<string, { title: string; order: number; data: SpotListItem[] }>();
    for (const spot of (spots.data ?? []).filter(match)) {
      const key = spot.region.slug;
      if (!byRegion.has(key)) byRegion.set(key, { title: l(spot.region.name), order: spot.region.sort_order, data: [] });
      byRegion.get(key)!.data.push(spot);
    }
    return [...byRegion.values()].sort((a, b) => a.order - b.order);
  }, [spots.data, l, query]);

  return (
    <Screen>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={st.header}>
          <T v="display">{m.explore.title}</T>
          <T color={colors.muted}>{m.explore.subtitle}</T>

          <View style={st.search}>
            <Icon name="search" size={18} color={colors.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={m.explore.search}
              placeholderTextColor={colors.muted}
              style={st.searchInput}
              returnKeyType="search"
              autoCorrect={false}
            />
            {query ? <IconButton icon="close" label={m.common.close} onPress={() => setQuery('')} /> : null}
          </View>
        </View>

        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
            <Chip label={m.explore.allSports} active={!sport} onPress={() => setSport(undefined)} icon="water-outline" />
            {SPORTS.map((s) => (
              <Chip key={s} sport={s} label={m.sport[s]} active={sport === s} onPress={() => setSport(sport === s ? undefined : s)} />
            ))}
          </ScrollView>
        </View>

        {spots.isLoading ? (
          <View style={{ padding: space.xl, gap: space.lg }}>
            <Skeleton height={20} style={{ width: 90 }} />
            <Skeleton height={200} />
            <Skeleton height={200} />
          </View>
        ) : spots.error ? (
          <QueryState isLoading={false} error={spots.error} onRetry={spots.refetch} />
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(s) => s.id}
            contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxxl }}
            stickySectionHeadersEnabled={false}
            keyboardDismissMode="on-drag"
            refreshing={spots.isRefetching}
            onRefresh={spots.refetch}
            ListEmptyComponent={<EmptyState icon="compass-outline" title={m.explore.noSpots} />}
            renderSectionHeader={({ section }) => (
              <T v="micro" color={colors.muted} style={{ marginTop: space.xl, marginBottom: space.md }}>
                {section.title.toLocaleUpperCase('tr')}
              </T>
            )}
            ItemSeparatorComponent={() => <View style={{ height: space.lg }} />}
            renderItem={({ item }) => {
              const schoolCount = item.schools[0]?.count ?? 0;
              return (
                <Pressable
                  onPress={() => router.push(`/spot/${item.slug}`)}
                  accessibilityRole="button"
                  accessibilityLabel={l(item.name)}
                  style={({ pressed }) => pressed && { transform: [{ scale: 0.985 }] }}
                >
                <Cover uri={item.cover_url} sport={item.sports[0]} style={st.card}>
                  <View style={st.cardTop}>
                    <Row gap={6}>
                      {item.sports.map((s) => (
                        <View key={s} style={st.sportBubble}>
                          <SportIcon sport={s} size={16} color={colors.surface} />
                        </View>
                      ))}
                    </Row>
                  </View>
                  <View style={st.cardBottom}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <T v="title" color={colors.surface}>{l(item.name)}</T>
                      <T v="caption" color="rgba(255,255,255,0.85)">
                        {l(item.region.name)} · {item.sports.map((s) => m.sport[s]).join(', ')}
                      </T>
                    </View>
                    <Pill tone="glass" icon="school-outline" label={fill(m.explore.schoolsCount, { count: schoolCount })} />
                  </View>
                </Cover>
                </Pressable>
              );
            }}
          />
        )}
      </SafeAreaView>
    </Screen>
  );
}

const st = StyleSheet.create({
  header: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.xs },
  search: {
    marginTop: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 48,
    paddingLeft: space.lg, paddingRight: 4, borderRadius: radius.md, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.line,
  },
  searchInput: { flex: 1, fontSize: 16, color: colors.ink, height: '100%' },
  chips: { gap: space.sm, paddingHorizontal: space.xl, paddingVertical: space.md },
  card: { height: 210, borderRadius: radius.xl, justifyContent: 'space-between' },
  cardTop: { padding: space.md, flexDirection: 'row' },
  cardBottom: { padding: space.lg, flexDirection: 'row', alignItems: 'flex-end', gap: space.md },
  sportBubble: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(6,26,38,0.45)', alignItems: 'center', justifyContent: 'center' },
});
