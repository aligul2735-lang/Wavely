import { router } from 'expo-router';
import { Alert, FlatList, View } from 'react-native';
import {
  canUserCancel,
  errorMessage,
  fill,
  formatPrice,
  formatSlot,
  isUpcoming,
  refundPctForUserCancel,
  type BookingStatus,
} from '@wavely/shared';
import { Badge, Body, Button, Card, QueryState, Row, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useCancelBooking, useMyBookings, useRespondToAlternative, type MyBooking } from '@/lib/queries';

const tone = (s: BookingStatus) =>
  s === 'confirmed' || s === 'completed' ? 'good' : s === 'requested' || s === 'alternative_proposed' ? 'warn' : 'neutral';

export default function Bookings() {
  const { m, l, locale } = useI18n();
  const { session } = useAuth();
  const q = useMyBookings(!!session);
  const cancel = useCancelBooking();
  const respond = useRespondToAlternative();

  if (!session) {
    return (
      <Screen>
        <View style={{ padding: 20, gap: 12 }}>
          <Body>{m.errors.auth_required}</Body>
          <Button label={m.tabs.account} onPress={() => router.push('/account')} />
        </View>
      </Screen>
    );
  }
  if (!q.data) {
    return (
      <Screen>
        <QueryState isLoading={q.isLoading} error={q.error} onRetry={q.refetch} />
      </Screen>
    );
  }

  const confirmCancel = (b: MyBooking) => {
    const pct = b.status === 'confirmed' ? refundPctForUserCancel(b.cancellation_snapshot, new Date(b.starts_at)) : 100;
    Alert.alert(m.booking.cancel, fill(m.booking.refundPreview, { pct }), [
      { text: m.common.close, style: 'cancel' },
      {
        text: m.booking.cancel,
        style: 'destructive',
        onPress: () => cancel.mutate(b.id, { onError: (e) => Alert.alert(errorMessage(e, locale)) }),
      },
    ]);
  };

  const upcoming = q.data.filter((b) => isUpcoming(b.status));
  const past = q.data.filter((b) => !isUpcoming(b.status));

  return (
    <Screen>
      <FlatList
        data={[...upcoming, ...past]}
        keyExtractor={(b) => b.id}
        contentContainerStyle={{ padding: 20, gap: 10 }}
        refreshing={q.isRefetching}
        onRefresh={q.refetch}
        ListEmptyComponent={<Body muted>{m.common.empty}</Body>}
        renderItem={({ item: b }) => (
          <Card onPress={() => router.push(`/school/${b.school.slug}`)}>
            <Row>
              <View style={{ flex: 1 }}>
                <Body>{l(b.service.title)}</Body>
              </View>
              <Badge label={m.status[b.status]} tone={tone(b.status)} />
            </Row>
            <Body muted>
              {b.school.name} · {formatSlot(new Date(b.starts_at), locale, b.school.timezone)}
            </Body>
            <Body muted>
              {formatPrice(Number(b.total_price), b.currency, locale)}
              {b.refund_pct != null && !isUpcoming(b.status) ? ` · %${b.refund_pct}` : ''}
            </Body>

            {b.status === 'alternative_proposed' && b.proposed_starts_at && (
              <View style={{ gap: 8, marginTop: 6 }}>
                <Body>→ {formatSlot(new Date(b.proposed_starts_at), locale, b.school.timezone)}</Body>
                <Row>
                  <Button label={m.booking.acceptAlternative} onPress={() => respond.mutate({ bookingId: b.id, accept: true })} />
                  <Button variant="secondary" label={m.booking.rejectAlternative} onPress={() => respond.mutate({ bookingId: b.id, accept: false })} />
                </Row>
              </View>
            )}
            {canUserCancel(b.status, new Date(b.starts_at)) && b.status !== 'alternative_proposed' && (
              <View style={{ marginTop: 6 }}>
                <Button variant="secondary" label={m.booking.cancel} onPress={() => confirmCancel(b)} />
              </View>
            )}
          </Card>
        )}
      />
    </Screen>
  );
}
