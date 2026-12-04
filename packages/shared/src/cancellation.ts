import type { Locale } from './types';

/** bookings.cancellation_snapshot / effective_cancellation_policy() çıktısı */
export interface CancellationPolicy {
  source: 'platform' | 'school';
  free_cancel_hours: number;
  late_cancel_refund_pct: number;
  no_show_refund_pct: number;
  weather_full_refund: boolean;
}

export const MAX_FREE_CANCEL_HOURS = 72;

export const PLATFORM_DEFAULT_POLICY: CancellationPolicy = {
  source: 'platform',
  free_cancel_hours: 24,
  late_cancel_refund_pct: 50,
  no_show_refund_pct: 0,
  weather_full_refund: true,
};

const HOUR_MS = 60 * 60 * 1000;

/**
 * Kullanıcı onaylı bir rezervasyonu iptal ederse iade yüzdesi.
 * SQL'deki refund_pct_for_user_cancel() ile aynı kuralı uygular; arayüzde önceden göstermek için.
 */
export function refundPctForUserCancel(policy: CancellationPolicy, startsAt: Date, at: Date = new Date()): number {
  const hoursLeft = (startsAt.getTime() - at.getTime()) / HOUR_MS;
  return hoursLeft >= policy.free_cancel_hours ? 100 : policy.late_cancel_refund_pct;
}

/** Ücretsiz iptal için son an */
export function freeCancelDeadline(policy: CancellationPolicy, startsAt: Date): Date {
  return new Date(startsAt.getTime() - policy.free_cancel_hours * HOUR_MS);
}

/** Rezervasyon ekranında gösterilecek kısa açıklama */
export function describePolicy(policy: CancellationPolicy, locale: Locale): string {
  const { free_cancel_hours: h, late_cancel_refund_pct: late, no_show_refund_pct: noShow } = policy;
  if (locale === 'en') {
    const parts = [
      h === 0 ? 'Free cancellation until the lesson starts.' : `Free cancellation up to ${h} hours before.`,
      h === 0 ? '' : late === 0 ? 'No refund after that.' : `${late}% refund after that.`,
      noShow === 0 ? 'No refund for no-shows.' : `${noShow}% refund for no-shows.`,
      policy.weather_full_refund ? 'Full refund if cancelled due to weather.' : '',
    ];
    return parts.filter(Boolean).join(' ');
  }
  const parts = [
    h === 0 ? 'Ders başlayana kadar ücretsiz iptal.' : `Dersten ${h} saat öncesine kadar ücretsiz iptal.`,
    h === 0 ? '' : late === 0 ? 'Sonrasında iade yok.' : `Sonrasında %${late} iade.`,
    noShow === 0 ? 'Gelmemede iade yok.' : `Gelmemede %${noShow} iade.`,
    policy.weather_full_refund ? 'Hava nedeniyle iptalde tam iade.' : '',
  ];
  return parts.filter(Boolean).join(' ');
}
