-- Wavely: konum araması (Supabase'de PostGIS hazır gelir)
create extension if not exists postgis with schema extensions;

alter table spots add column location extensions.geography(Point, 4326)
  generated always as (
    case when lat is not null and lng is not null
      then extensions.st_setsrid(extensions.st_makepoint(lng::float8, lat::float8), 4326)::extensions.geography
    end
  ) stored;
create index spots_location_idx on spots using gist (location);

alter table schools add column location extensions.geography(Point, 4326)
  generated always as (
    case when lat is not null and lng is not null
      then extensions.st_setsrid(extensions.st_makepoint(lng::float8, lat::float8), 4326)::extensions.geography
    end
  ) stored;
create index schools_location_idx on schools using gist (location);

-- Yakınımdaki spotlar (km), isteğe bağlı spor filtresi
create function nearby_spots(p_lat float8, p_lng float8, p_radius_km float8 default 150, p_sport text default null)
returns table (id uuid, slug text, name jsonb, distance_km float8, school_count bigint)
language sql stable set search_path = public, extensions as $$
  select s.id, s.slug, s.name,
         round((st_distance(s.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) / 1000)::numeric, 1)::float8,
         (select count(*) from schools sc where sc.spot_id = s.id and sc.status in ('verified', 'unclaimed'))
  from spots s
  where s.is_active
    and s.location is not null
    and st_dwithin(s.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_km * 1000)
    and (p_sport is null or p_sport = any (s.sports))
  order by 4
  limit 50;
$$;

grant execute on function nearby_spots(float8, float8, float8, text) to anon, authenticated;
