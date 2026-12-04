import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  toCreateBookingRpc,
  type BookingStatus,
  type CancellationPolicy,
  type CreateBookingInput,
  type Currency,
  type LocalizedText,
  type ServiceType,
  type Sport,
} from '@wavely/shared';
import { supabase } from './supabase';

// Not: `pnpm db:types` sonrası bu elle yazılmış tipler database.types.ts'ten türetilebilir.

export interface Region { id: string; slug: string; name: LocalizedText; sort_order: number }
export interface SpotListItem {
  id: string; slug: string; name: LocalizedText; sports: Sport[]; level: string; cover_url: string | null;
  region: Region; schools: { count: number }[];
}
export interface Spot {
  id: string; slug: string; name: LocalizedText; description: LocalizedText; sports: Sport[];
  wind_directions: string[]; season_months: number[]; level: string;
  cover_url: string | null; cover_credit: string | null; region: { name: LocalizedText };
}
export interface SchoolListItem {
  id: string; slug: string; name: string; status: string; rating_avg: number; rating_count: number;
  cover_url: string | null; school_sports: { sport: Sport }[];
  services: { price: number; currency: Currency; booking_mode: 'instant' | 'request' }[];
}
export interface Service {
  id: string; sport: Sport; type: ServiceType; title: LocalizedText; description: LocalizedText;
  duration_min: number | null; price: number; currency: Currency; max_participants: number;
  booking_mode: 'instant' | 'request'; school_id: string;
}
export interface Instructor {
  id: string; name: string; bio: LocalizedText; photo_url: string | null; years_experience: number | null;
  languages: string[]; sports: Sport[]; accepts_private: boolean; school_id: string;
  instructor_certifications?: { id: string; issuer: string; level: string | null; verified: boolean }[];
}
export interface School {
  id: string; slug: string; name: string; status: string; description: LocalizedText;
  website: string | null; instagram: string | null; phone: string | null; address: string | null;
  rating_avg: number; rating_count: number; timezone: string;
  cover_url: string | null; cover_credit: string | null;
  spot: { slug: string; name: LocalizedText };
  school_brands: { brand: { name: string } }[];
  school_media: { id: string; url: string; sort_order: number }[];
  services: Service[];
  instructors: (Instructor & { instructor_certifications: { verified: boolean }[] })[];
  rental_items: { id: string; category: string; size: string | null; quantity: number; brand: { name: string } | null }[];
  reviews: { id: string; rating: number; comment: string | null; created_at: string }[];
}
export interface Slot {
  id: string; starts_at: string; ends_at: string; capacity: number; booked_count: number; instructor_id: string | null;
}
export interface MyBooking {
  id: string; status: BookingStatus; starts_at: string; proposed_starts_at: string | null;
  participants: number; total_price: number; currency: Currency; refund_pct: number | null;
  cancellation_snapshot: CancellationPolicy;
  school: { name: string; slug: string; timezone: string };
  service: { title: LocalizedText; type: ServiceType };
}

export const keys = {
  spots: (sport?: Sport) => ['spots', sport ?? 'all'] as const,
  spot: (slug: string) => ['spot', slug] as const,
  school: (slug: string) => ['school', slug] as const,
  instructor: (id: string) => ['instructor', id] as const,
  sport: (slug: string) => ['sport', slug] as const,
  slots: (serviceId: string) => ['slots', serviceId] as const,
  policy: (schoolId: string) => ['policy', schoolId] as const,
  myBookings: ['my-bookings'] as const,
};

export function useSpots(sport?: Sport) {
  return useQuery({
    queryKey: keys.spots(sport),
    queryFn: async () => {
      let q = supabase
        .from('spots')
        .select('id, slug, name, sports, level, cover_url, region:regions!inner(id, slug, name, sort_order), schools(count)')
        .eq('is_active', true);
      if (sport) q = q.contains('sports', [sport]);
      const { data, error } = await q;
      if (error) throw error;
      return data as unknown as SpotListItem[];
    },
  });
}

export function useSpot(slug: string) {
  return useQuery({
    queryKey: keys.spot(slug),
    queryFn: async () => {
      const { data: spot, error } = await supabase
        .from('spots')
        .select('id, slug, name, description, sports, wind_directions, season_months, level, cover_url, cover_credit, region:regions(name)')
        .eq('slug', slug)
        .single();
      if (error) throw error;
      const { data: schools, error: e2 } = await supabase
        .from('schools')
        .select('id, slug, name, status, rating_avg, rating_count, cover_url, school_sports(sport), services(price, currency, booking_mode)')
        .eq('spot_id', spot.id)
        .order('status', { ascending: false }) // verified önce
        .order('rating_avg', { ascending: false });
      if (e2) throw e2;
      return { spot: spot as unknown as Spot, schools: schools as unknown as SchoolListItem[] };
    },
  });
}

export function useSchool(slug: string) {
  return useQuery({
    queryKey: keys.school(slug),
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schools')
        .select(`
          id, slug, name, status, description, website, instagram, phone, address, rating_avg, rating_count, timezone,
          cover_url, cover_credit,
          spot:spots(slug, name),
          school_brands(brand:brands(name)),
          school_media(id, url, sort_order),
          services(id, sport, type, title, description, duration_min, price, currency, max_participants, booking_mode, school_id),
          instructors(id, name, bio, photo_url, years_experience, languages, sports, accepts_private, school_id, instructor_certifications(verified)),
          rental_items(id, category, size, quantity, brand:brands(name)),
          reviews(id, rating, comment, created_at)
        `)
        .eq('slug', slug)
        .order('sort_order', { referencedTable: 'services' })
        .order('created_at', { referencedTable: 'reviews', ascending: false })
        .limit(10, { referencedTable: 'reviews' })
        .single();
      if (error) throw error;
      return data as unknown as School;
    },
  });
}

export function useCancellationPolicy(schoolId: string | undefined) {
  return useQuery({
    queryKey: keys.policy(schoolId ?? ''),
    enabled: !!schoolId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cancellation_policies')
        .select('school_id, free_cancel_hours, late_cancel_refund_pct, no_show_refund_pct, weather_full_refund')
        .or(`school_id.eq.${schoolId},school_id.is.null`);
      if (error) throw error;
      const own = data.find((p) => p.school_id === schoolId);
      const row = own ?? data.find((p) => p.school_id === null);
      if (!row) return null;
      const { school_id, ...rest } = row;
      return { source: school_id ? 'school' : 'platform', ...rest } as CancellationPolicy;
    },
  });
}

export function useInstructor(id: string) {
  return useQuery({
    queryKey: keys.instructor(id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('instructors')
        .select('id, name, bio, photo_url, years_experience, languages, sports, accepts_private, school_id, instructor_certifications(id, issuer, level, verified), school:schools(slug, name)')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as unknown as Instructor & { school: { slug: string; name: string } };
    },
  });
}

export function useSportGuide(slug: string) {
  return useQuery({
    queryKey: keys.sport(slug),
    queryFn: async () => {
      const { data, error } = await supabase.from('sports').select('slug, name, beginner_guide').eq('slug', slug).single();
      if (error) throw error;
      return data as { slug: Sport; name: LocalizedText; beginner_guide: Record<string, { intro: string; lessons: string; bring: string[]; provided: string[] }> };
    },
  });
}

export function useService(id: string) {
  return useQuery({
    queryKey: ['service', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('id, sport, type, title, description, duration_min, price, currency, max_participants, booking_mode, school_id, school:schools(name, slug, timezone, instructors(id, name, accepts_private, is_active), rental_items(id, category, size, quantity, is_active))')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as unknown as Service & {
        school: {
          name: string; slug: string; timezone: string;
          instructors: { id: string; name: string; accepts_private: boolean; is_active: boolean }[];
          rental_items: { id: string; category: string; size: string | null; quantity: number; is_active: boolean }[];
        };
      };
    },
  });
}

export function useSlots(serviceId: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.slots(serviceId),
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('availability_slots')
        .select('id, starts_at, ends_at, capacity, booked_count, instructor_id')
        .eq('service_id', serviceId)
        .gt('starts_at', new Date().toISOString())
        .order('starts_at')
        .limit(60);
      if (error) throw error;
      return (data as Slot[]).filter((s) => s.booked_count < s.capacity);
    },
  });
}

export function useMyBookings(enabled: boolean) {
  return useQuery({
    queryKey: keys.myBookings,
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bookings')
        .select('id, status, starts_at, proposed_starts_at, participants, total_price, currency, refund_pct, cancellation_snapshot, school:schools(name, slug, timezone), service:services(title, type)')
        .order('starts_at', { ascending: false });
      if (error) throw error;
      return data as unknown as MyBooking[];
    },
  });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateBookingInput) => {
      const { data, error } = await supabase.rpc('create_booking', toCreateBookingRpc(input));
      if (error) throw error;
      return data as { id: string; status: BookingStatus };
    },
    onSuccess: (_d, input) => {
      qc.invalidateQueries({ queryKey: keys.myBookings });
      qc.invalidateQueries({ queryKey: keys.slots(input.serviceId) });
    },
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (bookingId: string) => {
      const { error } = await supabase.rpc('cancel_booking', { p_booking: bookingId });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.myBookings }),
  });
}

export function useRespondToAlternative() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ bookingId, accept }: { bookingId: string; accept: boolean }) => {
      const { error } = await supabase.rpc('respond_to_alternative', { p_booking: bookingId, p_accept: accept });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.myBookings }),
  });
}
