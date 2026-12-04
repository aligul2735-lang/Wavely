import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { localized, messages, type LocalizedText, type Sport } from '@wavely/shared';
import { publicClient } from '@/lib/supabase';

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const db = publicClient();
  const { data: spot } = await db.from('spots').select('id, slug, name, description, sports').eq('slug', slug).maybeSingle();
  if (!spot) return null;
  const { data: schools } = await db
    .from('schools')
    .select('id, slug, name, status, rating_avg, rating_count')
    .eq('spot_id', spot.id)
    .order('status', { ascending: false });
  return {
    spot: spot as { name: LocalizedText; description: LocalizedText; sports: Sport[] },
    schools: (schools ?? []) as { id: string; slug: string; name: string; status: string; rating_avg: number; rating_count: number }[],
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load((await params).slug);
  if (!data) return {};
  const name = localized(data.spot.name, 'tr');
  return { title: `${name} sörf okulları`, description: localized(data.spot.description, 'tr') };
}

export default async function SpotPage({ params }: Props) {
  const data = await load((await params).slug);
  if (!data) notFound();
  const m = messages.tr;
  return (
    <>
      <h1>{localized(data.spot.name, 'tr')}</h1>
      <p>{localized(data.spot.description, 'tr')}</p>
      <p className="muted">{data.spot.sports.map((s) => m.sport[s]).join(' · ')}</p>
      <h2>{m.spot.schools}</h2>
      {data.schools.length === 0 && <p className="muted">{m.spot.noSchools}</p>}
      <div className="grid">
        {data.schools.map((s) => (
          <Link key={s.id} href={`/okul/${s.slug}`} className="card">
            <strong>{s.name}</strong>
            <div className="muted">
              {s.rating_count > 0 ? `★ ${Number(s.rating_avg).toFixed(1)} (${s.rating_count})` : ''}
            </div>
            {s.status === 'unclaimed' && <span className="badge">{m.school.unclaimed}</span>}
          </Link>
        ))}
      </div>
    </>
  );
}
