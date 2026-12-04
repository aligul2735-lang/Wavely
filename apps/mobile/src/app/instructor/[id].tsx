import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Avatar, Button, Card, Icon, InfoTile, QueryState, Row, Screen, Section, SportIcon, StickyFooter, T, colors } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useInstructor, useSchool } from '@/lib/queries';
import { space } from '@/theme';

const LANG_NAMES: Record<string, { tr: string; en: string }> = {
  tr: { tr: 'Türkçe', en: 'Turkish' },
  en: { tr: 'İngilizce', en: 'English' },
  de: { tr: 'Almanca', en: 'German' },
  ru: { tr: 'Rusça', en: 'Russian' },
  fr: { tr: 'Fransızca', en: 'French' },
  it: { tr: 'İtalyanca', en: 'Italian' },
  es: { tr: 'İspanyolca', en: 'Spanish' },
  nl: { tr: 'Felemenkçe', en: 'Dutch' },
};

export default function InstructorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { m, l, locale, fill } = useI18n();
  const q = useInstructor(id);
  const school = useSchool(q.data?.school.slug ?? '');

  if (!q.data) {
    return (
      <Screen>
        <QueryState isLoading={q.isLoading} error={q.error} onRetry={q.refetch} />
      </Screen>
    );
  }
  const ins = q.data;
  const privateLesson = school.data?.status === 'verified'
    ? school.data.services.find((s) => s.type === 'private_lesson' && ins.sports.includes(s.sport))
    : undefined;
  const canBook = !!privateLesson && ins.accepts_private;
  const languages = ins.languages.map((c) => LANG_NAMES[c]?.[locale] ?? c.toUpperCase()).join(', ');

  return (
    <Screen>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: canBook ? 140 : space.xxxl }}>
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <Avatar name={ins.name} uri={ins.photo_url} size={96} />
          <T v="title" style={{ marginTop: space.sm }}>{ins.name}</T>
          <Pressable onPress={() => router.push(`/school/${ins.school.slug}`)}>
            <Row gap={4}>
              <Icon name="business-outline" size={14} color={colors.sea} />
              <T v="caption" color={colors.sea}>{ins.school.name}</T>
            </Row>
          </Pressable>
          <Row gap={space.sm}>
            {ins.sports.map((s) => <SportIcon key={s} sport={s} size={20} color={colors.inkSoft} />)}
          </Row>
        </View>

        <Row gap={space.sm} style={{ marginTop: space.xl }}>
          {ins.years_experience ? (
            <InfoTile icon="time-outline" label={m.instructor.experienceLabel} value={fill(m.instructor.experience, { count: ins.years_experience })} />
          ) : null}
          {languages ? <InfoTile icon="chatbubbles-outline" label={m.instructor.languages} value={languages} /> : null}
        </Row>

        {!!l(ins.bio) && (
          <Section title={m.school.about}>
            <T color={colors.inkSoft}>{l(ins.bio)}</T>
          </Section>
        )}

        {(ins.instructor_certifications ?? []).length > 0 && (
          <Section title={m.instructor.certifications}>
            {ins.instructor_certifications!.map((c) => (
              <Card key={c.id}>
                <Row gap={space.md}>
                  <Icon name="ribbon-outline" size={22} color={colors.sea} />
                  <T v="bodyStrong" style={{ flex: 1 }}>{[c.issuer, c.level].filter(Boolean).join(' · ')}</T>
                  {c.verified && (
                    <Row gap={4}>
                      <Icon name="checkmark-circle" size={16} color={colors.good} />
                      <T v="caption" color={colors.good}>{m.instructor.verified}</T>
                    </Row>
                  )}
                </Row>
              </Card>
            ))}
          </Section>
        )}
      </ScrollView>

      {canBook && (
        <StickyFooter>
          <Button
            style={{ flex: 1 }}
            icon="calendar-outline"
            label={m.instructor.bookPrivate}
            onPress={() => router.push({ pathname: '/book/[serviceId]', params: { serviceId: privateLesson!.id, instructorId: ins.id } })}
          />
        </StickyFooter>
      )}
    </Screen>
  );
}
