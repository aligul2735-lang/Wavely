import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Image, ScrollView, View } from 'react-native';
import { Badge, Body, Button, Card, H1, QueryState, Row, Screen, Section } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useInstructor, useSchool } from '@/lib/queries';

const LANG_NAMES: Record<string, { tr: string; en: string }> = {
  tr: { tr: 'Türkçe', en: 'Turkish' },
  en: { tr: 'İngilizce', en: 'English' },
  de: { tr: 'Almanca', en: 'German' },
  ru: { tr: 'Rusça', en: 'Russian' },
  fr: { tr: 'Fransızca', en: 'French' },
  it: { tr: 'İtalyanca', en: 'Italian' },
  es: { tr: 'İspanyolca', en: 'Spanish' },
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

  return (
    <Screen>
      <Stack.Screen options={{ title: ins.name }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
        <Row gap={16}>
          {ins.photo_url ? (
            <Image source={{ uri: ins.photo_url }} style={{ width: 80, height: 80, borderRadius: 40 }} />
          ) : null}
          <View style={{ flex: 1 }}>
            <H1>{ins.name}</H1>
            <Body muted onPress={() => router.push(`/school/${ins.school.slug}`)}>{ins.school.name}</Body>
          </View>
        </Row>

        <View style={{ marginTop: 12, gap: 4 }}>
          <Body muted>{ins.sports.map((s) => m.sport[s]).join(' · ')}</Body>
          {ins.years_experience ? <Body muted>{fill(m.instructor.experience, { count: ins.years_experience })}</Body> : null}
        </View>

        {!!l(ins.bio) && (
          <View style={{ marginTop: 16 }}>
            <Body>{l(ins.bio)}</Body>
          </View>
        )}

        {ins.languages.length > 0 && (
          <Section title={m.instructor.languages}>
            <Body>{ins.languages.map((c) => LANG_NAMES[c]?.[locale] ?? c.toUpperCase()).join(', ')}</Body>
          </Section>
        )}

        {(ins.instructor_certifications ?? []).length > 0 && (
          <Section title={m.instructor.certifications}>
            {ins.instructor_certifications!.map((c) => (
              <Card key={c.id}>
                <Row>
                  <View style={{ flex: 1 }}>
                    <Body>{[c.issuer, c.level].filter(Boolean).join(' · ')}</Body>
                  </View>
                  {c.verified && <Badge label={m.instructor.verified} tone="good" />}
                </Row>
              </Card>
            ))}
          </Section>
        )}

        {privateLesson && ins.accepts_private && (
          <View style={{ marginTop: 28 }}>
            <Button
              label={m.instructor.bookPrivate}
              onPress={() => router.push({ pathname: '/book/[serviceId]', params: { serviceId: privateLesson.id, instructorId: ins.id } })}
            />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
