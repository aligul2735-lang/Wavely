import type { BookingMode, BookingStatus, ServiceType } from './types';

/** Ürün kuralı: dersler anında onaylı, kiralama ve paketler talep usulü. (SQL: services.booking_mode) */
export function bookingModeFor(type: ServiceType): BookingMode {
  return type === 'group_lesson' || type === 'private_lesson' ? 'instant' : 'request';
}

export function isLesson(type: ServiceType): boolean {
  return type === 'group_lesson' || type === 'private_lesson';
}

/** Kullanıcının iptal edebileceği durumlar (SQL: cancel_booking) */
export function canUserCancel(status: BookingStatus, startsAt: Date, now: Date = new Date()): boolean {
  if (status === 'requested' || status === 'alternative_proposed') return true;
  return status === 'confirmed' && startsAt.getTime() > now.getTime();
}

/** Ekranlarda "aktif" sekmesinde gösterilenler */
export function isUpcoming(status: BookingStatus): boolean {
  return status === 'requested' || status === 'alternative_proposed' || status === 'confirmed';
}

/** Kullanıcının bir aksiyon alması gereken durum */
export function needsUserAction(status: BookingStatus): boolean {
  return status === 'alternative_proposed';
}
