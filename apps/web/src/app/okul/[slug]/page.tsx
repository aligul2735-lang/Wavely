import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  describePolicy,
  formatDuration,
  formatPrice,
  localized,
  messages,
  type CancellationPolicy,
  type Currency,
  type LocalizedText,
  type ServiceType,
  type Sport,
} from '@wavely/shared';
import { publicClient } from '@/lib/supabase';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

interface SchoolPage {
  id: string; slug: string; name: string; status: string; description: LocalizedText;
  website: string | null; instagram: string | null; phone: string | null;
  rating_avg: number; rating_count: number;
  spot: { slug: string; name: LocalizedText };
  school_brands: { brand: { name: string } }[];
  services: { id: string; type: ServiceType; sport: Sport; title: LocalizedText; price: number; currency: Currency; duration_min: number | null; booking_mode: string }[];
  instructors: { id: string; name: string; sports: Sport[]; years_experience: number | null }[];
}

async function load(slug: string) {
  const db = publicClient();
  const { data } = await db
    .from('schools')
    .select(`id, slug, name, status, description, website, instagram, phone, rating_avg, rating_count,
      spot:spots(slug, name), school_brands(brand:brands(name)),
      services(id, type, sport, title, price, currency, duration_min, booking_mode),
      instructors(id, name, sports, years_experience)`)
    .eq('slug', slug)
    .maybeSingle();
  if (!data) return null;
  const school = data as unknown as SchoolPage;
  const { data: policies } = await db
    .from('cancellation_policies')
    .select('school_id, free_cancel_hours, late_cancel_refund_pct, no_show_refund_pct, weather_full_refund')
    .or(`school_id.eq.${school.id},school_id.is.null`);
  const row = policies?.find((p) => p.school_id === school.id) ?? policies?.find((p) => p.school_id === null);
  const policy = row ? ({ ...row, source: row.school_id ? 'school' : 'platform' } as CancellationPolicy) : null;
  return { school, policy };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load((await params).slug);
  if (!data) return {};
  return { title: data.school.name, description: localized(data.school.description, 'tr').slice(0, 160) };
}

export default async function SchoolPage({ params }: Props) {
  const data = await load((await params).slug);
  if (!data) notFound();
  const { school, policy } = data;
  const m = messages.tr;

  return (
    <>
      <Link href={`/spot/${school.spot.slug}`} className="muted">← {localized(school.spot.name, 'tr')}</Link>
      <h1>{school.name}</h1>
      {school.rating_count > 0 && <p>★ {Number(school.rating_avg).toFixed(1)} ({school.rating_count})</p>}
      {school.status === 'unclaimed' && <p className="badge">{m.school.unclaimed}</p>}
      <p>{localized(school.description, 'tr')}</p>
      <p>
        {school.website && <a href={school.website} rel="nofollow noopener" target="_blank">{m.common.website}</a>}
        {school.instagram && <> · <a href={`https://instagram.com/${school.instagram}`} target="_blank" rel="noopener">Instagram</a></>}
      </p>
      {school.school_brands.length > 0 && (
        <p className="muted">{m.school.brands}: {school.school_brands.map((b) => b.brand.name).join(', ')}</p>
      )}

      <h2>{m.school.lessons} ve {m.school.rentals.toLowerCase()}</h2>
      <div className="grid">
        {school.services.map((s) => (
          <div key={s.id} className="card">
            <strong>{localized(s.title, 'tr')}</strong>
            <div>{formatPrice(Number(s.price), s.currency, 'tr')}{s.duration_min ? ` · ${formatDuration(s.duration_min, 'tr')}` : ''}</div>
            <span className={`badge ${s.booking_mode === 'instant' ? 'good' : ''}`}>
              {s.booking_mode === 'instant' ? m.school.instant : m.school.onRequest}
            </span>
          </div>
        ))}
      </div>
      {/* Faz 3: web'den rezervasyon akışı (giriş + create_booking RPC) buraya gelecek */}

      {school.instructors.length > 0 && (
        <>
          <h2>{m.school.instructors}</h2>
          <div className="grid">
            {school.instructors.map((i) => (
              <div key={i.id} className="card">
                <strong>{i.name}</strong>
                <div className="muted">{i.sports.map((s) => m.sport[s]).join(' · ')}{i.years_experience ? ` · ${i.years_experience} yıl` : ''}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {policy && (
        <>
          <h2>{m.school.cancellation}</h2>
          <p className="muted">{describePolicy(policy, 'tr')}</p>
        </>
      )}
    </>
  );
}
