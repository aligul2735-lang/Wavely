import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import {
  createBookingInput,
  describePolicy,
  errorMessage,
  formatDuration,
  formatPrice,
  isLesson,
  type Locale,
} from '@wavely/shared';
import { Button, Card, Chip, EmptyState, Icon, Pill, QueryState, Row, Screen, Skeleton, StickyFooter, T, colors } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useCancellationPolicy, useCreateBooking, useService, useSlots, type Slot } from '@/lib/queries';
import { radius, space } from '@/theme';

const REQUEST_TIMES = ['09:00', '11:00', '13:00', '15:00', '17:00'];

const intl = (l: Locale) => (l === 'tr' ? 'tr-TR' : 'en-GB');

/** Okulun saat dilimine göre YYYY-MM-DD */
const dayKey = (d: Date, timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(d);

/** Önümüzdeki 14 gün (Türkiye saatine göre) */
function nextDays(count: number, timeZone: string): string[] {
  return Array.from({ length: count }, (_, i) => dayKey(new Date(Date.now() + (i + 1) * 86400_000), timeZone));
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

  const [day, setDay] = useState<string>();
  const [slotId, setSlotId] = useState<string>();
  const [time, setTime] = useState<string>();
  const [participants, setParticipants] = useState(1);
  const [items, setItems] = useState<string[]>([]);
  const [note, setNote] = useState('');

  const tz = service.data?.school.timezone ?? 'Europe/Istanbul';

  // Slotları güne göre grupla
  const slotsByDay = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots.data ?? []) {
      if (instructorId && s.instructor_id !== instructorId) continue;
      const k = dayKey(new Date(s.starts_at), tz);
      map.set(k, [...(map.get(k) ?? []), s]);
    }
    return map;
  }, [slots.data, instructorId, tz]);

  const days = lesson ? [...slotsByDay.keys()] : nextDays(14, tz);

  // İlk uygun günü otomatik seç
  useEffect(() => {
    if (!day && days.length) setDay(days[0]);
  }, [day, days]);

  if (!service.data) {
    return (
      <Screen>
        <QueryState isLoading={service.isLoading} error={service.error} onRetry={service.refetch} />
      </Screen>
    );
  }

  const svc = service.data;
  const selectedSlot = slots.data?.find((s) => s.id === slotId);
  const freeSeats = selectedSlot ? selectedSlot.capacity - selectedSlot.booked_count : svc.max_participants;
  const maxPeople = Math.max(1, Math.min(svc.max_participants, freeSeats));
  const total = Number(svc.price) * participants;
  const instructorName = svc.school.instructors.find((i) => i.id === instructorId)?.name;
  const ready = lesson ? !!slotId : !!(day && time);
  const timeLabel = (iso: string) => new Intl.DateTimeFormat(intl(locale), { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(new Date(iso));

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
      // Türkiye UTC+3 sabit (yaz saati yok). Başka ülkelere açılırken okulun saat dilimine göre hesaplanmalı.
      startsAt: !lesson && day && time ? `${day}T${time}:00+03:00` : undefined,
      instructorId: instructorId || undefined,
      note: note.trim() || undefined,
      items: items.map((id) => ({ rentalItemId: id, quantity: 1 })),
    });
    if (!parsed.success) {
      Alert.alert(errorMessage({ message: parsed.error.issues[0]?.message }, locale));
      return;
    }
    create.mutate(parsed.data, {
      onSuccess: (booking) =>
        router.replace({
          pathname: '/book/success',
          params: {
            status: booking.status,
            title: l(svc.title),
            school: svc.school.name,
            when: lesson && selectedSlot ? selectedSlot.starts_at : parsed.data.startsAt?.toISOString() ?? '',
            tz,
          },
        }),
      onError: (err) => Alert.alert(errorMessage(err, locale)),
    });
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: svc.school.name }} />
      <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: 160 }} keyboardShouldPersistTaps="handled">
        <T v="title">{l(svc.title)}</T>
        <T color={colors.muted} style={{ marginTop: 2 }}>
          {[svc.duration_min ? formatDuration(svc.duration_min, locale) : null, instructorName].filter(Boolean).join(' · ')}
        </T>

        <Card style={[st.info, { backgroundColor: svc.booking_mode === 'instant' ? colors.goodSoft : colors.seaSoft }]}>
          <Row gap={space.md} style={{ alignItems: 'flex-start' }}>
            <Icon name={svc.booking_mode === 'instant' ? 'flash' : 'time-outline'} size={20} color={svc.booking_mode === 'instant' ? colors.good : colors.sea} />
            <T v="caption" color={colors.inkSoft} style={{ flex: 1, fontSize: 14 }}>
              {svc.booking_mode === 'instant' ? m.booking.instantInfo : m.booking.requestInfo}
            </T>
          </Row>
        </Card>

        {/* 1. Ne zaman */}
        <StepTitle n={1} title={m.booking.stepWhen} />
        {lesson && slots.isLoading ? (
          <Skeleton height={140} />
        ) : lesson && days.length === 0 ? (
          <EmptyState icon="calendar-outline" title={m.booking.noSlots} />
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }} style={{ marginHorizontal: -space.xl }}>
              <View style={{ width: space.xl - space.sm }} />
              {days.map((d) => (
                <DayPill
                  key={d}
                  iso={d}
                  locale={locale}
                  active={day === d}
                  onPress={() => {
                    setDay(d);
                    setSlotId(undefined);
                  }}
                />
              ))}
              <View style={{ width: space.xl - space.sm }} />
            </ScrollView>

            <View style={st.timeGrid}>
              {lesson
                ? (slotsByDay.get(day ?? '') ?? []).map((s) => {
                    const left = s.capacity - s.booked_count;
                    const active = slotId === s.id;
                    return (
                      <Pressable
                        key={s.id}
                        onPress={() => {
                          setSlotId(s.id);
                          setParticipants((p) => Math.min(p, left));
                        }}
                        style={[st.timeCell, active && st.timeCellActive]}
                      >
                        <T v="bodyStrong" color={active ? colors.surface : colors.ink}>{timeLabel(s.starts_at)}</T>
                        {s.capacity > 1 && (
                          <T v="caption" color={active ? 'rgba(255,255,255,0.85)' : left <= 2 ? colors.coral : colors.muted}>
                            {fill(m.booking.seatsLeft, { count: left })}
                          </T>
                        )}
                      </Pressable>
                    );
                  })
                : REQUEST_TIMES.map((t) => (
                    <Pressable key={t} onPress={() => setTime(t)} style={[st.timeCell, time === t && st.timeCellActive]}>
                      <T v="bodyStrong" color={time === t ? colors.surface : colors.ink}>{t}</T>
                    </Pressable>
                  ))}
            </View>
          </>
        )}

        {/* 2. Kaç kişi */}
        {svc.max_participants > 1 && (
          <>
            <StepTitle n={2} title={m.booking.stepPeople} />
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <View>
                  <T v="bodyStrong">{m.booking.participants}</T>
                  <T v="caption" color={colors.muted}>{fill(m.school.upTo, { count: maxPeople })}</T>
                </View>
                <Row gap={space.lg}>
                  <Stepper icon="remove" disabled={participants <= 1} onPress={() => setParticipants((p) => Math.max(1, p - 1))} />
                  <T v="title" style={{ minWidth: 24, textAlign: 'center' }}>{participants}</T>
                  <Stepper icon="add" disabled={participants >= maxPeople} onPress={() => setParticipants((p) => Math.min(maxPeople, p + 1))} />
                </Row>
              </Row>
            </Card>
          </>
        )}

        {/* Ekipman (kiralama) */}
        {svc.type === 'rental' && svc.school.rental_items.some((r) => r.is_active) && (
          <>
            <StepTitle n={svc.max_participants > 1 ? 3 : 2} title={m.booking.stepEquipment} />
            <Row wrap gap={space.sm}>
              {svc.school.rental_items
                .filter((r) => r.is_active)
                .map((r) => (
                  <Chip
                    key={r.id}
                    label={[r.category, r.size].filter(Boolean).join(' ')}
                    icon={items.includes(r.id) ? 'checkmark' : undefined}
                    active={items.includes(r.id)}
                    onPress={() => setItems((cur) => (cur.includes(r.id) ? cur.filter((x) => x !== r.id) : [...cur, r.id]))}
                  />
                ))}
            </Row>
          </>
        )}

        <T v="heading" style={{ marginTop: space.xxl, marginBottom: space.md }}>{m.booking.stepNote}</T>
        <TextInput value={note} onChangeText={setNote} multiline maxLength={500} style={st.input} placeholderTextColor={colors.muted} />

        {policy.data && (
          <Row gap={space.sm} style={{ marginTop: space.xl, alignItems: 'flex-start' }}>
            <Icon name="shield-checkmark-outline" size={18} color={colors.muted} />
            <T v="caption" color={colors.muted} style={{ flex: 1 }}>{describePolicy(policy.data, locale)}</T>
          </Row>
        )}
      </ScrollView>

      <StickyFooter>
        <View style={{ flex: 1 }}>
          <T v="heading">{formatPrice(total, svc.currency, locale)}</T>
          <T v="caption" color={colors.muted}>{m.booking.payAtSchool}</T>
        </View>
        <Button
          label={svc.booking_mode === 'instant' ? m.booking.confirmCta : m.booking.requestCta}
          onPress={submit}
          disabled={!ready}
          loading={create.isPending}
        />
      </StickyFooter>
    </Screen>
  );
}

function StepTitle({ n, title }: { n: number; title: string }) {
  return (
    <Row gap={space.sm} style={{ marginTop: space.xxl, marginBottom: space.md }}>
      <View style={st.stepNo}>
        <T v="micro" color={colors.surface}>{n}</T>
      </View>
      <T v="heading">{title}</T>
    </Row>
  );
}

function DayPill({ iso, locale, active, onPress }: { iso: string; locale: Locale; active: boolean; onPress: () => void }) {
  const d = new Date(`${iso}T12:00:00Z`);
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intl(locale), { ...o, timeZone: 'UTC' }).format(d);
  const fg = active ? colors.surface : colors.ink;
  return (
    <Pressable onPress={onPress} style={[st.day, active && st.dayActive]} accessibilityRole="button" accessibilityState={{ selected: active }}>
      <T v="micro" color={active ? 'rgba(255,255,255,0.8)' : colors.muted}>{fmt({ weekday: 'short' }).toLocaleUpperCase('tr')}</T>
      <T v="title" color={fg}>{fmt({ day: 'numeric' })}</T>
      <T v="caption" color={active ? 'rgba(255,255,255,0.8)' : colors.muted}>{fmt({ month: 'short' })}</T>
    </Pressable>
  );
}

function Stepper({ icon, onPress, disabled }: { icon: 'add' | 'remove'; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[st.stepper, disabled && { opacity: 0.35 }]} hitSlop={6}>
      <Icon name={icon} size={20} color={colors.sea} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  info: { marginTop: space.lg, shadowOpacity: 0, elevation: 0 },
  stepNo: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  day: {
    width: 64, paddingVertical: space.md, borderRadius: radius.md, alignItems: 'center', gap: 2,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line,
  },
  dayActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.lg },
  timeCell: {
    minWidth: 96, paddingVertical: space.md, paddingHorizontal: space.md, borderRadius: radius.md, alignItems: 'center',
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line,
  },
  timeCellActive: { backgroundColor: colors.sea, borderColor: colors.sea },
  stepper: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  input: {
    minHeight: 88, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.surface,
    padding: space.md, fontSize: 15, color: colors.ink, textAlignVertical: 'top',
  },
});
