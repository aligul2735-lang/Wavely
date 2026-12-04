import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Image, Linking, ScrollView, View } from 'react-native';
import { describePolicy, formatDuration, formatPrice, isLesson } from '@wavely/shared';
import { Badge, Body, Button, Card, H1, QueryState, Row, Screen, Section, Stars } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useCancellationPolicy, useSchool, type Service } from '@/lib/queries';

export default function SchoolScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { m, l, locale, fill } = useI18n();
  const q = useSchool(slug);
  const policy = useCancellationPolicy(q.data?.id);

  if (!q.data) {
    return (
      <Screen>
        <QueryState isLoading={q.isLoading} error={q.error} onRetry={q.refetch} />
      </Screen>
    );
  }
  const school = q.data;
  const bookable = school.status === 'verified';
  const lessons = school.services.filter((s) => isLesson(s.type) || s.type === 'package');
  const rentals = school.services.filter((s) => s.type === 'rental');
  const media = [...school.school_media].sort((a, b) => a.sort_order - b.sort_order);
  const firstSport = school.services[0]?.sport;

  const serviceCard = (svc: Service) => (
    <Card key={svc.id}>
      <Body>{l(svc.title)}</Body>
      {!!l(svc.description) && <Body muted>{l(svc.description)}</Body>}
      <Row wrap>
        <Body>
          {formatPrice(Number(svc.price), svc.currency, locale)}
          {svc.max_participants > 1 && isLesson(svc.type) ? ` ${m.school.perPerson}` : ''}
        </Body>
        {svc.duration_min ? <Body muted>· {formatDuration(svc.duration_min, locale)}</Body> : null}
        {svc.max_participants > 1 ? <Body muted>· {fill(m.school.upTo, { count: svc.max_participants })}</Body> : null}
      </Row>
      <Row>
        <Badge label={svc.booking_mode === 'instant' ? m.school.instant : m.school.onRequest} tone={svc.booking_mode === 'instant' ? 'good' : 'neutral'} />
      </Row>
      {bookable && (
        <View style={{ marginTop: 6 }}>
          <Button
            label={svc.booking_mode === 'instant' ? m.school.book : m.school.request}
            onPress={() => router.push(`/book/${svc.id}`)}
          />
        </View>
      )}
    </Card>
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: school.name }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        {media.length > 0 && (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {media.map((img) => (
              <Image key={img.id} source={{ uri: img.url }} style={{ width: 360, height: 220 }} resizeMode="cover" />
            ))}
          </ScrollView>
        )}

        <View style={{ padding: 20 }}>
          <H1>{school.name}</H1>
          <Row>
            <Body muted>{l(school.spot.name)}</Body>
            <Stars value={Number(school.rating_avg)} count={school.rating_count} />
          </Row>
          {!bookable && (
            <View style={{ marginTop: 12, gap: 8 }}>
              <Badge label={m.school.unclaimed} tone="warn" />
            </View>
          )}

          <Section title={m.school.about}>
            <Body>{l(school.description)}</Body>
            <Row wrap>
              {school.website && <Button variant="secondary" label={m.common.website} onPress={() => Linking.openURL(school.website!)} />}
              {school.phone && <Button variant="secondary" label={m.common.call} onPress={() => Linking.openURL(`tel:${school.phone}`)} />}
              {school.instagram && (
                <Button variant="secondary" label="Instagram" onPress={() => Linking.openURL(`https://instagram.com/${school.instagram}`)} />
              )}
            </Row>
          </Section>

          {school.school_brands.length > 0 && (
            <Section title={m.school.brands}>
              <Body>{school.school_brands.map((b) => b.brand.name).join(' · ')}</Body>
            </Section>
          )}

          {firstSport && (
            <Card style={{ marginTop: 24 }} onPress={() => router.push(`/guide/${firstSport}`)}>
              <Body>{m.school.firstTime}</Body>
              <Body muted>{fill(m.guide.title, { sport: m.sport[firstSport] })} →</Body>
            </Card>
          )}

          {lessons.length > 0 && <Section title={m.school.lessons}>{lessons.map(serviceCard)}</Section>}

          {rentals.length > 0 && (
            <Section title={m.school.rentals}>
              {rentals.map(serviceCard)}
              {school.rental_items.length > 0 && (
                <Body muted>
                  {school.rental_items
                    .map((r) => [r.brand?.name, r.category, r.size].filter(Boolean).join(' '))
                    .join(' · ')}
                </Body>
              )}
            </Section>
          )}

          {school.instructors.length > 0 && (
            <Section title={m.school.instructors}>
              {school.instructors.map((ins) => (
                <Card key={ins.id} onPress={() => router.push(`/instructor/${ins.id}`)}>
                  <Body>{ins.name}</Body>
                  <Body muted>
                    {ins.sports.map((s) => m.sport[s]).join(' · ')}
                    {ins.years_experience ? ` · ${fill(m.instructor.experience, { count: ins.years_experience })}` : ''}
                  </Body>
                </Card>
              ))}
            </Section>
          )}

          {policy.data && (
            <Section title={m.school.cancellation}>
              <Body muted>{describePolicy(policy.data, locale)}</Body>
            </Section>
          )}

          {school.reviews.length > 0 && (
            <Section title={m.school.reviews}>
              {school.reviews.map((r) => (
                <Card key={r.id}>
                  <Body>{'★'.repeat(r.rating)}</Body>
                  {r.comment && <Body>{r.comment}</Body>}
                </Card>
              ))}
            </Section>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}
