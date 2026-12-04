import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { describePolicy, formatDuration, formatPrice, isLesson, type Locale } from '@wavely/shared';
import {
  Avatar, Button, Card, Cover, Icon, IconButton, Pill, QueryState, Row, Screen, Section,
  SportIcon, Stars, StickyFooter, T, colors,
} from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useCancellationPolicy, useSchool, type School, type Service } from '@/lib/queries';
import { radius, space } from '@/theme';

export default function SchoolScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { m, l, locale, fill } = useI18n();
  const { width } = useWindowDimensions();
  const q = useSchool(slug);
  const policy = useCancellationPolicy(q.data?.id);
  const scroll = useRef<ScrollView>(null);
  const [lessonsY, setLessonsY] = useState(0);
  const [page, setPage] = useState(0);
  const [aboutOpen, setAboutOpen] = useState(false);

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

  const school = q.data;
  const bookable = school.status === 'verified';
  const lessons = school.services.filter((s) => isLesson(s.type) || s.type === 'package');
  const rentals = school.services.filter((s) => s.type === 'rental');
  const photos = [
    ...(school.cover_url ? [school.cover_url] : []),
    ...[...school.school_media].sort((a, b) => a.sort_order - b.sort_order).map((p) => p.url),
  ].filter((u, i, all) => all.indexOf(u) === i);
  const sport = school.services[0]?.sport;
  const prices = school.services.map((s) => Number(s.price)).filter((p) => p > 0);
  const fromPrice = prices.length ? Math.min(...prices) : null;
  const currency = school.services[0]?.currency ?? 'TRY';
  const certified = school.instructors.filter((i) => i.instructor_certifications.some((c) => c.verified)).length;
  const description = l(school.description);

  return (
    <Screen>
      {header}
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 140 }}>
        {/* Galeri */}
        <View>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          >
            {(photos.length ? photos : [null]).map((uri, i) => (
              <Cover key={uri ?? i} uri={uri} sport={sport} style={{ width, height: 320 }} />
            ))}
          </ScrollView>
          {photos.length > 1 && (
            <Row gap={6} style={st.dots}>
              {photos.map((u, i) => <View key={u} style={[st.dot, i === page && st.dotActive]} />)}
            </Row>
          )}
        </View>

        <View style={st.body}>
          <Pressable onPress={() => router.push(`/spot/${school.spot.slug}`)}>
            <Row gap={4}>
              <Icon name="location-outline" size={14} color={colors.sea} />
              <T v="caption" color={colors.sea}>{l(school.spot.name)}</T>
            </Row>
          </Pressable>
          <T v="display" style={{ marginTop: 4 }}>{school.name}</T>
          <Row gap={space.md} wrap style={{ marginTop: space.sm }}>
            <Stars value={Number(school.rating_avg)} count={school.rating_count} />
            {certified > 0 && <Pill tone="sea" icon="ribbon-outline" label={fill(m.school.certified, { count: certified })} />}
            {!bookable && <Pill tone="warn" icon="information-circle-outline" label={m.school.notBookable} />}
          </Row>

          {!bookable && (
            <Card style={{ marginTop: space.lg, backgroundColor: colors.warnSoft }}>
              <T color={colors.inkSoft}>{m.school.unclaimed}</T>
            </Card>
          )}

          {/* İletişim */}
          <Row gap={space.sm} wrap style={{ marginTop: space.lg }}>
            {school.phone && <Button size="md" variant="secondary" icon="call-outline" label={m.common.call} onPress={() => Linking.openURL(`tel:${school.phone}`)} />}
            {school.website && <Button size="md" variant="secondary" icon="globe-outline" label={m.common.website} onPress={() => Linking.openURL(school.website!)} />}
            {school.instagram && <Button size="md" variant="secondary" icon="logo-instagram" label="Instagram" onPress={() => Linking.openURL(`https://instagram.com/${school.instagram}`)} />}
          </Row>

          {!!description && (
            <Section title={m.school.about}>
              <T color={colors.inkSoft} numberOfLines={aboutOpen ? undefined : 4}>{description}</T>
              {description.length > 180 && (
                <T v="bodyStrong" color={colors.sea} onPress={() => setAboutOpen(!aboutOpen)}>
                  {aboutOpen ? m.common.showLess : m.common.readMore}
                </T>
              )}
            </Section>
          )}

          {school.school_brands.length > 0 && (
            <Section title={m.school.brands}>
              <Row wrap gap={space.sm}>
                {school.school_brands.map((b) => <Pill key={b.brand.name} label={b.brand.name} />)}
              </Row>
            </Section>
          )}

          {sport && (
            <Card style={{ marginTop: space.xxl, backgroundColor: colors.seaSoft }} onPress={() => router.push(`/guide/${sport}`)}>
              <Row gap={space.md}>
                <SportIcon sport={sport} size={28} color={colors.sea} />
                <View style={{ flex: 1 }}>
                  <T v="bodyStrong">{m.school.firstTime}</T>
                  <T v="caption" color={colors.inkSoft}>{fill(m.guide.title, { sport: m.sport[sport] })}</T>
                </View>
                <Icon name="chevron-forward" color={colors.sea} />
              </Row>
            </Card>
          )}

          {lessons.length > 0 && (
            <View onLayout={(e) => setLessonsY(e.nativeEvent.layout.y)}>
              <Section title={m.school.lessons}>
                {lessons.map((svc) => <ServiceRow key={svc.id} svc={svc} bookable={bookable} />)}
              </Section>
            </View>
          )}

          {rentals.length > 0 && (
            <Section title={m.school.rentals}>
              {rentals.map((svc) => <ServiceRow key={svc.id} svc={svc} bookable={bookable} />)}
              {school.rental_items.length > 0 && (
                <View style={{ gap: space.sm }}>
                  <T v="micro" color={colors.muted}>{m.school.rentalEquipment.toLocaleUpperCase('tr')}</T>
                  <Row wrap gap={space.sm}>
                    {school.rental_items.map((r) => (
                      <Pill key={r.id} label={[r.brand?.name, r.category, r.size].filter(Boolean).join(' ')} />
                    ))}
                  </Row>
                </View>
              )}
            </Section>
          )}

          {school.instructors.length > 0 && (
            <Section title={m.school.instructors}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md, paddingRight: space.xl }} style={{ marginHorizontal: -space.xl, paddingLeft: space.xl }}>
                {school.instructors.map((ins) => (
                  <Card key={ins.id} style={st.instructor} onPress={() => router.push(`/instructor/${ins.id}`)}>
                    <Avatar name={ins.name} uri={ins.photo_url} size={64} />
                    <T v="bodyStrong" numberOfLines={1} style={{ marginTop: space.sm }}>{ins.name}</T>
                    <T v="caption" color={colors.muted} numberOfLines={1}>
                      {ins.years_experience ? fill(m.instructor.experience, { count: ins.years_experience }) : ins.sports.map((s) => m.sport[s]).join(', ')}
                    </T>
                    {ins.instructor_certifications.some((c) => c.verified) && (
                      <Row gap={4} style={{ marginTop: 4 }}>
                        <Icon name="checkmark-circle" size={14} color={colors.good} />
                        <T v="caption" color={colors.good}>{m.instructor.verified}</T>
                      </Row>
                    )}
                  </Card>
                ))}
              </ScrollView>
            </Section>
          )}

          {policy.data && (
            <Section title={m.school.cancellation}>
              <Card>
                <Row gap={space.md} style={{ alignItems: 'flex-start' }}>
                  <Icon name="shield-checkmark-outline" size={22} color={colors.sea} />
                  <T color={colors.inkSoft} style={{ flex: 1 }}>{describePolicy(policy.data, locale)}</T>
                </Row>
              </Card>
            </Section>
          )}

          <Section title={m.school.reviews}>
            {school.reviews.length === 0 ? (
              <T color={colors.muted}>{m.school.noReviews}</T>
            ) : (
              school.reviews.map((r) => <ReviewCard key={r.id} review={r} locale={locale} />)
            )}
          </Section>
        </View>
      </ScrollView>

      <StickyFooter>
        {bookable ? (
          <>
            <View style={{ flex: 1 }}>
              {fromPrice !== null && (
                <T v="heading">{fill(m.common.fromPrice, { price: formatPrice(fromPrice, currency, locale) })}</T>
              )}
              <T v="caption" color={colors.muted}>{m.booking.payAtSchool}</T>
            </View>
            <Button label={m.school.chooseLesson} onPress={() => scroll.current?.scrollTo({ y: lessonsY + 320 - 80, animated: true })} />
          </>
        ) : (
          <>
            <T color={colors.muted} style={{ flex: 1 }}>{m.school.notBookable}</T>
            {school.phone && <Button label={m.common.call} icon="call" onPress={() => Linking.openURL(`tel:${school.phone}`)} />}
          </>
        )}
      </StickyFooter>
    </Screen>
  );
}

function ServiceRow({ svc, bookable }: { svc: Service; bookable: boolean }) {
  const { m, l, locale, fill } = useI18n();
  const instant = svc.booking_mode === 'instant';
  const meta = [
    svc.duration_min ? formatDuration(svc.duration_min, locale) : null,
    svc.max_participants > 1 ? fill(m.school.upTo, { count: svc.max_participants }) : null,
  ].filter(Boolean).join(' · ');

  return (
    <Card onPress={bookable ? () => router.push(`/book/${svc.id}`) : undefined}>
      <Row style={{ alignItems: 'flex-start' }} gap={space.md}>
        <View style={st.serviceIcon}>
          <SportIcon sport={svc.sport} size={22} color={colors.sea} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="bodyStrong">{l(svc.title)}</T>
          {!!meta && <T v="caption" color={colors.muted}>{meta}</T>}
          {!!l(svc.description) && <T v="caption" color={colors.inkSoft} numberOfLines={2}>{l(svc.description)}</T>}
          <Pill tone={instant ? 'good' : 'neutral'} icon={instant ? 'flash' : 'time-outline'} label={instant ? m.school.instant : m.school.onRequest} />
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <T v="heading">{formatPrice(Number(svc.price), svc.currency, locale)}</T>
          {svc.max_participants > 1 && isLesson(svc.type) && <T v="caption" color={colors.muted}>{m.school.perPerson}</T>}
          {bookable && <Icon name="chevron-forward" size={18} color={colors.muted} />}
        </View>
      </Row>
    </Card>
  );
}

function ReviewCard({ review, locale }: { review: School['reviews'][number]; locale: Locale }) {
  const date = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', { month: 'long', year: 'numeric' }).format(new Date(review.created_at));
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={2}>
          {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name={n <= review.rating ? 'star' : 'star-outline'} size={14} color="#F5B301" />)}
        </Row>
        <T v="caption" color={colors.muted}>{date}</T>
      </Row>
      {review.comment && <T color={colors.inkSoft} style={{ marginTop: space.sm }}>{review.comment}</T>}
    </Card>
  );
}

const st = StyleSheet.create({
  body: { padding: space.xl },
  dots: { position: 'absolute', bottom: space.md, alignSelf: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { width: 18, backgroundColor: colors.surface },
  instructor: { width: 150, alignItems: 'flex-start' },
  serviceIcon: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.seaSoft, alignItems: 'center', justifyContent: 'center' },
});
