import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import {
  canUserCancel,
  errorMessage,
  fill,
  formatPrice,
  isUpcoming,
  refundPctForUserCancel,
  type BookingStatus,
  type Locale,
} from '@wavely/shared';
import { Button, Card, EmptyState, Icon, Pill, QueryState, Row, Screen, Skeleton, T, colors, type PillTone } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useCancelBooking, useMyBookings, useRespondToAlternative, type MyBooking } from '@/lib/queries';
import { radius, space } from '@/theme';

const TONE: Record<BookingStatus, PillTone> = {
  requested: 'warn',
  alternative_proposed: 'warn',
  confirmed: 'good',
  completed: 'sea',
  declined: 'bad',
  expired: 'neutral',
  cancelled_by_user: 'neutral',
  cancelled_by_school: 'bad',
  cancelled_weather: 'neutral',
  no_show: 'neutral',
};

export default function Bookings() {
  const { m } = useI18n();
  const { session } = useAuth();
  const q = useMyBookings(!!session);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');

  if (!session) {
    return (
      <Screen>
        <EmptyState
          icon="lock-closed-outline"
          title={m.booking.signInTitle}
          action={<Button label={m.account.signIn} onPress={() => router.push('/account')} />}
        />
      </Screen>
    );
  }

  const upcoming = (q.data ?? []).filter((b) => isUpcoming(b.status)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = (q.data ?? []).filter((b) => !isUpcoming(b.status));
  const data = tab === 'upcoming' ? upcoming : past;

  return (
    <Screen>
      <View style={st.segment}>
        {(['upcoming', 'past'] as const).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[st.segmentItem, tab === k && st.segmentActive]}>
            <T v="bodyStrong" color={tab === k ? colors.ink : colors.muted}>
              {k === 'upcoming' ? m.booking.upcoming : m.booking.past}
              {k === 'upcoming' && upcoming.length > 0 ? ` (${upcoming.length})` : ''}
            </T>
          </Pressable>
        ))}
      </View>

      {q.isLoading ? (
        <View style={{ padding: space.xl, gap: space.md }}>
          <Skeleton height={120} />
          <Skeleton height={120} />
        </View>
      ) : q.error ? (
        <QueryState isLoading={false} error={q.error} onRetry={q.refetch} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(b) => b.id}
          contentContainerStyle={{ padding: space.xl, gap: space.md }}
          refreshing={q.isRefetching}
          onRefresh={q.refetch}
          ListEmptyComponent={
            <EmptyState
              icon="calendar-clear-outline"
              title={m.booking.emptyTitle}
              body={m.booking.emptyBody}
              action={<Button label={m.booking.exploreCta} icon="compass-outline" onPress={() => router.navigate('/')} />}
            />
          }
          renderItem={({ item }) => <BookingCard b={item} />}
        />
      )}
    </Screen>
  );
}

function BookingCard({ b }: { b: MyBooking }) {
  const { m, l, locale } = useI18n();
  const cancel = useCancelBooking();
  const respond = useRespondToAlternative();
  const start = new Date(b.starts_at);
  const tz = b.school.timezone;
  const fmt = (o: Intl.DateTimeFormatOptions, d: Date = start) =>
    new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', { ...o, timeZone: tz }).format(d);
  const faded = !isUpcoming(b.status);

  const confirmCancel = () => {
    const pct = b.status === 'confirmed' ? refundPctForUserCancel(b.cancellation_snapshot, start) : 100;
    Alert.alert(m.booking.cancel, fill(m.booking.refundPreview, { pct }), [
      { text: m.common.close, style: 'cancel' },
      { text: m.booking.cancel, style: 'destructive', onPress: () => cancel.mutate(b.id, { onError: (e) => Alert.alert(errorMessage(e, locale)) }) },
    ]);
  };

  return (
    <Card style={faded && { opacity: 0.75 }}>
      <Row gap={space.lg} style={{ alignItems: 'flex-start' }}>
        <View style={st.dateBlock}>
          <T v="micro" color={colors.sea}>{fmt({ month: 'short' }).toLocaleUpperCase(locale)}</T>
          <T v="title" color={colors.sea}>{fmt({ day: 'numeric' })}</T>
          <T v="caption" color={colors.sea}>{fmt({ weekday: 'short' })}</T>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Pill label={m.status[b.status]} tone={TONE[b.status]} />
          <T v="bodyStrong" numberOfLines={2}>{l(b.service.title)}</T>
          <Pressable onPress={() => router.push(`/school/${b.school.slug}`)}>
            <T v="caption" color={colors.sea}>{b.school.name}</T>
          </Pressable>
          <Row gap={space.md}>
            <Row gap={4}>
              <Icon name="time-outline" size={14} color={colors.muted} />
              <T v="caption" color={colors.muted}>{fmt({ hour: '2-digit', minute: '2-digit' })}</T>
            </Row>
            <Row gap={4}>
              <Icon name="people-outline" size={14} color={colors.muted} />
              <T v="caption" color={colors.muted}>{b.participants}</T>
            </Row>
            <T v="caption" color={colors.ink} style={{ fontWeight: '700' }}>{formatPrice(Number(b.total_price), b.currency, locale as Locale)}</T>
          </Row>
          {b.refund_pct != null && faded && <T v="caption" color={colors.muted}>%{b.refund_pct}</T>}
        </View>
      </Row>

      {b.status === 'alternative_proposed' && b.proposed_starts_at && (
        <View style={st.alternative}>
          <Row gap={space.sm}>
            <Icon name="swap-horizontal" size={16} color={colors.warn} />
            <T v="bodyStrong">{fmt({ weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }, new Date(b.proposed_starts_at))}</T>
          </Row>
          <Row gap={space.sm}>
            <Button size="md" style={{ flex: 1 }} label={m.booking.acceptAlternative} onPress={() => respond.mutate({ bookingId: b.id, accept: true })} loading={respond.isPending} />
            <Button size="md" variant="secondary" label={m.booking.rejectAlternative} onPress={() => respond.mutate({ bookingId: b.id, accept: false })} />
          </Row>
        </View>
      )}

      {canUserCancel(b.status, start) && b.status !== 'alternative_proposed' && (
        <Button size="md" variant="danger" label={m.booking.cancel} onPress={confirmCancel} loading={cancel.isPending} style={{ marginTop: space.md }} />
      )}
    </Card>
  );
}

const st = StyleSheet.create({
  segment: {
    flexDirection: 'row', margin: space.xl, marginBottom: 0, padding: 4, borderRadius: radius.md, backgroundColor: '#ECE6DB',
  },
  segmentItem: { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  segmentActive: { backgroundColor: colors.surface },
  dateBlock: { width: 58, paddingVertical: space.sm, borderRadius: radius.md, backgroundColor: colors.seaSoft, alignItems: 'center' },
  alternative: { marginTop: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: colors.warnSoft, gap: space.md },
});
