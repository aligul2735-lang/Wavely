import Link from 'next/link';
import { localized, messages, type LocalizedText, type Sport } from '@wavely/shared';
import { publicClient } from '@/lib/supabase';

export const revalidate = 300;

interface Row {
  id: string;
  slug: string;
  name: LocalizedText;
  sports: Sport[];
  region: { slug: string; name: LocalizedText; sort_order: number };
  schools: { count: number }[];
}

export default async function Home() {
  const m = messages.tr;
  const { data, error } = await publicClient()
    .from('spots')
    .select('id, slug, name, sports, region:regions!inner(slug, name, sort_order), schools(count)')
    .eq('is_active', true);
  if (error) throw error;
  const spots = data as unknown as Row[];

  const regions = [...new Map(spots.map((s) => [s.region.slug, s.region])).values()].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <>
      <h1>{m.explore.title}</h1>
      {regions.map((r) => (
        <section key={r.slug}>
          <h2>{localized(r.name, 'tr')}</h2>
          <div className="grid">
            {spots
              .filter((s) => s.region.slug === r.slug)
              .map((s) => (
                <Link key={s.id} href={`/spot/${s.slug}`} className="card">
                  <strong>{localized(s.name, 'tr')}</strong>
                  <div className="muted">
                    {s.sports.map((x) => m.sport[x]).join(' · ')} · {s.schools[0]?.count ?? 0} okul
                  </div>
                </Link>
              ))}
          </div>
        </section>
      ))}
    </>
  );
}
