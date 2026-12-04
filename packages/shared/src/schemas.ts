import { z } from 'zod';
import { MAX_FREE_CANCEL_HOURS } from './cancellation';
import { LOCALES, SERVICE_TYPES, SPORTS } from './types';

const localizedText = z
  .object({ tr: z.string().trim().max(5000).optional(), en: z.string().trim().max(5000).optional() })
  .refine((v) => !!(v.tr || v.en), { message: 'required' });

/**
 * create_booking() girdisi. Dersler slot ister; kiralama/paket gelecekte bir başlangıç saati ister.
 */
export const createBookingInput = z
  .object({
    serviceId: z.string().uuid(),
    serviceType: z.enum(SERVICE_TYPES),
    participants: z.number().int().min(1).max(20),
    slotId: z.string().uuid().optional(),
    startsAt: z.coerce.date().optional(),
    instructorId: z.string().uuid().optional(),
    note: z.string().trim().max(500).optional(),
    items: z
      .array(z.object({ rentalItemId: z.string().uuid(), quantity: z.number().int().min(1).max(20) }))
      .max(10)
      .default([]),
  })
  .superRefine((v, ctx) => {
    const lesson = v.serviceType === 'group_lesson' || v.serviceType === 'private_lesson';
    if (lesson && !v.slotId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['slotId'], message: 'slot_required' });
    }
    if (!lesson && (!v.startsAt || v.startsAt.getTime() <= Date.now())) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['startsAt'], message: 'invalid_start_time' });
    }
  });
export type CreateBookingInput = z.infer<typeof createBookingInput>;

/** Supabase RPC parametrelerine çevirir */
export function toCreateBookingRpc(input: CreateBookingInput) {
  return {
    p_service: input.serviceId,
    p_participants: input.participants,
    p_slot: input.slotId ?? null,
    p_starts_at: input.startsAt?.toISOString() ?? null,
    p_instructor: input.instructorId ?? null,
    p_note: input.note ?? null,
    p_items: input.items.map((i) => ({ rental_item_id: i.rentalItemId, quantity: i.quantity })),
  };
}

export const cancellationPolicyInput = z.object({
  free_cancel_hours: z.number().int().min(0).max(MAX_FREE_CANCEL_HOURS),
  late_cancel_refund_pct: z.number().int().min(0).max(100),
  no_show_refund_pct: z.number().int().min(0).max(100),
  weather_full_refund: z.boolean(),
});

export const schoolProfileInput = z.object({
  name: z.string().trim().min(2).max(120),
  description: localizedText,
  website: z.string().url().optional().or(z.literal('')),
  instagram: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9._]{1,30}$/, 'instagram_handle')
    .optional()
    .or(z.literal('')),
  phone: z.string().trim().regex(/^\+?[0-9 ]{7,20}$/, 'phone').optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
});

export const instructorInput = z.object({
  name: z.string().trim().min(2).max(120),
  bio: localizedText,
  years_experience: z.number().int().min(0).max(60).optional(),
  languages: z.array(z.string().length(2)).max(10),
  sports: z.array(z.enum(SPORTS)).min(1),
  accepts_private: z.boolean(),
});

export const serviceInput = z.object({
  sport: z.enum(SPORTS),
  type: z.enum(SERVICE_TYPES),
  title: localizedText,
  description: localizedText.optional(),
  duration_min: z.number().int().min(15).max(24 * 60),
  price: z.number().min(0).max(1_000_000),
  currency: z.enum(['TRY', 'EUR', 'USD']),
  max_participants: z.number().int().min(1).max(50),
});

export const reviewInput = z.object({
  bookingId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
});

export const profileInput = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^\+?[0-9 ]{7,20}$/, 'phone').optional().or(z.literal('')),
  locale: z.enum(LOCALES),
});
