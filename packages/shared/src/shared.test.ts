import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PLATFORM_DEFAULT_POLICY,
  bookingModeFor,
  canUserCancel,
  createBookingInput,
  cancellationPolicyInput,
  describePolicy,
  errorMessage,
  fill,
  formatDuration,
  freeCancelDeadline,
  localized,
  messages,
  refundPctForUserCancel,
  toCreateBookingRpc,
} from './index';

const H = 3600_000;
const now = new Date('2027-06-10T09:00:00Z');
const uuid = '7b1f6a52-7c55-4a32-9a58-9a1f3c2f1a01';

test('dersler anında, kiralama ve paket talep usulü', () => {
  assert.equal(bookingModeFor('group_lesson'), 'instant');
  assert.equal(bookingModeFor('private_lesson'), 'instant');
  assert.equal(bookingModeFor('rental'), 'request');
  assert.equal(bookingModeFor('package'), 'request');
});

test('iade: ücretsiz iptal süresinden önce tam, sonra geç iptal oranı', () => {
  const p = PLATFORM_DEFAULT_POLICY; // 24 saat, %50
  assert.equal(refundPctForUserCancel(p, new Date(now.getTime() + 25 * H), now), 100);
  assert.equal(refundPctForUserCancel(p, new Date(now.getTime() + 24 * H), now), 100);
  assert.equal(refundPctForUserCancel(p, new Date(now.getTime() + 23 * H), now), 50);
  const school = { ...p, source: 'school' as const, free_cancel_hours: 12, late_cancel_refund_pct: 0 };
  assert.equal(refundPctForUserCancel(school, new Date(now.getTime() + 2 * H), now), 0);
  assert.deepEqual(freeCancelDeadline(school, new Date(now.getTime() + 12 * H)), now);
});

test('iptal edilebilir durumlar', () => {
  const future = new Date(now.getTime() + H);
  assert.equal(canUserCancel('confirmed', future, now), true);
  assert.equal(canUserCancel('confirmed', new Date(now.getTime() - H), now), false);
  assert.equal(canUserCancel('requested', future, now), true);
  assert.equal(canUserCancel('completed', future, now), false);
});

test('iptal kuralı metni', () => {
  assert.equal(
    describePolicy(PLATFORM_DEFAULT_POLICY, 'tr'),
    'Dersten 24 saat öncesine kadar ücretsiz iptal. Sonrasında %50 iade. Gelmemede iade yok. Hava nedeniyle iptalde tam iade.',
  );
  assert.match(describePolicy(PLATFORM_DEFAULT_POLICY, 'en'), /^Free cancellation up to 24 hours before\. 50% refund/);
});

test('iptal kuralı formu 72 saati aşamaz', () => {
  const base = { late_cancel_refund_pct: 50, no_show_refund_pct: 0, weather_full_refund: true };
  assert.equal(cancellationPolicyInput.safeParse({ ...base, free_cancel_hours: 72 }).success, true);
  assert.equal(cancellationPolicyInput.safeParse({ ...base, free_cancel_hours: 73 }).success, false);
});

test('rezervasyon girdisi: ders slot ister, kiralama ileri tarih ister', () => {
  const lessonNoSlot = createBookingInput.safeParse({ serviceId: uuid, serviceType: 'group_lesson', participants: 2 });
  assert.equal(lessonNoSlot.success, false);
  assert.equal(lessonNoSlot.error?.issues[0]?.message, 'slot_required');

  const rentalPast = createBookingInput.safeParse({
    serviceId: uuid, serviceType: 'rental', participants: 1, startsAt: '2000-01-01T10:00:00Z',
  });
  assert.equal(rentalPast.success, false);

  const rental = createBookingInput.parse({
    serviceId: uuid, serviceType: 'rental', participants: 1,
    startsAt: new Date(Date.now() + 48 * H).toISOString(),
    items: [{ rentalItemId: uuid, quantity: 2 }],
  });
  const rpc = toCreateBookingRpc(rental);
  assert.equal(rpc.p_slot, null);
  assert.deepEqual(rpc.p_items, [{ rental_item_id: uuid, quantity: 2 }]);
});

test('çok dilli alan ve metin yardımcıları', () => {
  assert.equal(localized({ tr: 'Merhaba', en: 'Hello' }, 'en'), 'Hello');
  assert.equal(localized({ tr: 'Merhaba' }, 'en'), 'Merhaba');
  assert.equal(localized(null, 'tr'), '');
  assert.equal(fill(messages.tr.explore.schoolsCount, { count: 3 }), '3 okul');
  assert.equal(errorMessage({ message: 'slot_full' }, 'tr'), 'Bu saat doldu, başka bir saat seç.');
  assert.equal(errorMessage(new Error('weird'), 'en'), 'Something went wrong. Please try again.');
  assert.equal(formatDuration(90, 'tr'), '1 saat 30 dk');
});

test('sezon ayları aralık olarak yazılır', async () => {
  const { formatMonths } = await import('./format');
  assert.equal(formatMonths([5, 6, 7, 8, 9, 10], 'tr'), 'May–Eki');
  assert.equal(formatMonths([1, 2, 3, 9, 10, 11, 12], 'tr'), 'Eyl–Mar');
  assert.equal(formatMonths([6, 7, 8, 9], 'en'), 'Jun–Sep');
  assert.equal(formatMonths([1, 2, 3, 10, 11, 12], 'tr'), 'Eki–Mar');
  assert.equal(formatMonths([1, 3, 5], 'tr'), 'Oca, Mar, May');
  assert.equal(formatMonths([], 'tr'), '');
});
