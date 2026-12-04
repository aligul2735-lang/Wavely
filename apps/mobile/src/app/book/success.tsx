import { Stack, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BookingStatus } from '@wavely/shared';
import { Button, Card, Icon, Row, Screen, T, colors } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { space } from '@/theme';

export default function BookingSuccess() {
  const { status, title, school, when, tz } = useLocalSearchParams<{
    status: BookingStatus; title: string; school: string; when: string; tz: string;
  }>();
  const { m, locale } = useI18n();
  const confirmed = status === 'confirmed';
  const whenText = when
    ? new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: tz || 'Europe/Istanbul',
      }).format(new Date(when))
    : '';

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <SafeAreaView style={{ flex: 1, padding: space.xl, justifyContent: 'center' }}>
        <View style={{ alignItems: 'center', gap: space.md }}>
          <View style={[st.badge, { backgroundColor: confirmed ? colors.goodSoft : colors.seaSoft }]}>
            <Icon name={confirmed ? 'checkmark' : 'paper-plane-outline'} size={40} color={confirmed ? colors.good : colors.sea} />
          </View>
          <T v="title" style={{ textAlign: 'center' }}>{confirmed ? m.booking.successConfirmed : m.booking.successRequested}</T>
          {!confirmed && <T color={colors.muted} style={{ textAlign: 'center' }}>{m.booking.requestInfo}</T>}
        </View>

        <Card style={{ marginTop: space.xxl, gap: space.md }}>
          <T v="bodyStrong">{title}</T>
          <Row gap={space.sm}>
            <Icon name="business-outline" size={16} color={colors.muted} />
            <T color={colors.inkSoft}>{school}</T>
          </Row>
          {!!whenText && (
            <Row gap={space.sm}>
              <Icon name="calendar-outline" size={16} color={colors.muted} />
              <T color={colors.inkSoft}>{whenText}</T>
            </Row>
          )}
          <Row gap={space.sm}>
            <Icon name="wallet-outline" size={16} color={colors.muted} />
            <T color={colors.inkSoft}>{m.booking.payAtSchool}</T>
          </Row>
        </Card>

        <View style={{ gap: space.sm, marginTop: space.xxl }}>
          <Button label={m.booking.goToBookings} onPress={() => { router.dismissAll(); router.navigate('/bookings'); }} />
          <Button label={m.booking.backToExplore} variant="ghost" onPress={() => { router.dismissAll(); router.navigate('/'); }} />
        </View>
      </SafeAreaView>
    </Screen>
  );
}

const st = StyleSheet.create({
  badge: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
});
