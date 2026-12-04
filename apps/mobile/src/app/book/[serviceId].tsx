import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import {
  createBookingInput,
  describePolicy,
  errorMessage,
  formatPrice,
  formatSlot,
  isLesson,
} from '@wavely/shared';
import { Body, Button, Chip, H1, QueryState, Row, Screen, Section, colors } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useCancellationPolicy, useCreateBooking, useService, useSlots } from '@/lib/queries';

const REQUEST_TIMES = ['09:00', '11:00', '13:00', '15:00', '17:00'];

/** Önümüzdeki 14 gün, YYYY-MM-DD (Türkiye saatine göre) */
function nextDays(count: number): string[] {
  const out: string[] = [];
  const now = new Date(Date.now() + 3 * 3600_000); // UTC+3
  for (let i = 1; i <= count; i++) {
    const d = new Date(now.getTime() + i * 86400_000);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export default function BookScreen() {
  const { serviceId, instructorId } = useLocalSearchParams<{ serviceId: string; instructorId?: string }>();
  const { m, l, locale, fill } = useI18n();
  const { session } = useAuth();
  const service = useService(serviceId);
  const lesson = service.data ? isLesson(service.data.type) : false;
  const slots = useSlots(serviceId, lesson);
  const policy = useCancellationPolicy(service.data?.school_id);
  const create = useCreateBooking();

  const [slotId, setSlotId] = useState<string>();
  const [day, setDay] = useState<string>();
  const [time, setTime] = useState<string>();
  const [participants, setParticipants] = useState(1);
  const [items, setItems] = useState<string[]>([]);
  const [note, setNote] = useState('');

  const visibleSlots = useMemo(
    () => (slots.data ?? []).filter((s) => !instructorId || s.instructor_id === instructorId),
    [slots.data, instructorId],
  );

  if (!service.data) {
    return (
      <Screen>
        <QueryState isLoading={service.isLoading} error={service.error} onRetry={service.refetch} />
      </Screen>
    );
  }
  const svc = service.data;
  const tz = svc.school.timezone;
  const selectedSlot = visibleSlots.find((s) => s.id === slotId);
  const freeSeats = selectedSlot ? selectedSlot.capacity - selectedSlot.booked_count : svc.max_participants;
  const maxPeople = Math.min(svc.max_participants, freeSeats);
  const total = Number(svc.price) * participants;
  const instructorName = svc.school.instructors.find((i) => i.id === instructorId)?.name;

  const submit = () => {
    if (!session) {
      router.push('/account');
      return;
    }
    const parsed = createBookingInput.safeParse({
      serviceId: svc.id,
      serviceType: svc.type,
      participants,
      slotId: lesson ? slotId : undefined,
      // Türkiye UTC+3 sabit (yaz saati yok). Başka ülkelere açılırken okul saat dilimine göre hesaplanmalı.
      startsAt: !lesson && day && time ? `${day}T${time}:00+03:00` : undefined,
      instructorId: instructorId || undefined,
      note: note || undefined,
      items: items.map((id) => ({ rentalItemId: id, quantity: 1 })),
    });
    if (!parsed.success) {
      Alert.alert(errorMessage({ message: parsed.error.issues[0]?.message }, locale));
      return;
    }
    create.mutate(parsed.data, {
      onSuccess: (booking) => {
        Alert.alert(m.status[booking.status]);
        router.dismissAll();
        router.replace('/bookings');
      },
      onError: (err) => Alert.alert(errorMessage(err, locale)),
    });
  };

  const ready = lesson ? !!slotId : !!(day && time);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <H1>{l(svc.title)}</H1>
        <Body muted>
          {svc.school.name}
          {instructorName ? ` · ${instructorName}` : ''}
        </Body>

        {lesson ? (
          <Section title={m.booking.pickSlot}>
            {slots.isLoading || slots.error ? (
              <QueryState isLoading={slots.isLoading} error={slots.error} onRetry={slots.refetch} />
            ) : visibleSlots.length === 0 ? (
              <Body muted>{m.common.empty}</Body>
            ) : (
              <Row wrap>
                {visibleSlots.map((s) => (
                  <Chip
                    key={s.id}
                    label={formatSlot(new Date(s.starts_at), locale, tz)}
                    active={slotId === s.id}
                    onPress={() => {
                      setSlotId(s.id);
                      setParticipants((p) => Math.min(p, s.capacity - s.booked_count));
                    }}
                  />
                ))}
              </Row>
            )}
          </Section>
        ) : (
          <Section title={m.booking.pickDate}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {nextDays(14).map((d) => (
                <Chip
                  key={d}
                  label={new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short', weekday: 'short', timeZone: 'UTC' }).format(new Date(d))}
                  active={day === d}
                  onPress={() => setDay(d)}
                />
              ))}
            </ScrollView>
            <Row wrap>
              {REQUEST_TIMES.map((t) => (
                <Chip key={t} label={t} active={time === t} onPress={() => setTime(t)} />
              ))}
            </Row>
            {svc.type === 'rental' && svc.school.rental_items.filter((r) => r.is_active).length > 0 && (
              <Row wrap>
                {svc.school.rental_items
                  .filter((r) => r.is_active)
                  .map((r) => (
                    <Chip
                      key={r.id}
                      label={[r.category, r.size].filter(Boolean).join(' ')}
                      active={items.includes(r.id)}
                      onPress={() => setItems((cur) => (cur.includes(r.id) ? cur.filter((x) => x !== r.id) : [...cur, r.id]))}
                    />
                  ))}
              </Row>
            )}
          </Section>
        )}

        {svc.max_participants > 1 && (
          <Section title={m.booking.participants}>
            <Row gap={16}>
              <Button variant="secondary" label="−" onPress={() => setParticipants((p) => Math.max(1, p - 1))} disabled={participants <= 1} />
              <Body>{participants}</Body>
              <Button variant="secondary" label="+" onPress={() => setParticipants((p) => Math.min(maxPeople, p + 1))} disabled={participants >= maxPeople} />
              <Body muted>{fill(m.school.upTo, { count: maxPeople })}</Body>
            </Row>
          </Section>
        )}

        <Section title={m.booking.note}>
          <TextInput value={note} onChangeText={setNote} multiline maxLength={500} style={st.input} placeholder="…" />
        </Section>

        <Section title={m.booking.total}>
          <Body>{formatPrice(total, svc.currency, locale)}</Body>
          <Body muted>{m.booking.payAtSchool}</Body>
          {policy.data && <Body muted>{describePolicy(policy.data, locale)}</Body>}
        </Section>

        <View style={{ marginTop: 24 }}>
          <Button
            label={svc.booking_mode === 'instant' ? m.booking.confirmCta : m.booking.requestCta}
            onPress={submit}
            disabled={!ready}
            loading={create.isPending}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const st = StyleSheet.create({
  input: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    backgroundColor: colors.white,
    padding: 12,
    fontSize: 15,
    textAlignVertical: 'top',
  },
});
