-- Wavely: çekirdek şema
-- Çok dilli alanlar jsonb: {"tr": "...", "en": "..."}

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tipler
-- ---------------------------------------------------------------------------
create type school_status as enum ('unclaimed', 'pending', 'verified', 'suspended');
create type member_role as enum ('owner', 'manager');
create type service_type as enum ('group_lesson', 'private_lesson', 'rental', 'package');
create type booking_mode as enum ('instant', 'request');
create type booking_status as enum (
  'requested',             -- kiralama/paket talebi, okul yanıtı bekleniyor
  'alternative_proposed',  -- okul başka saat önerdi, kullanıcı yanıtı bekleniyor
  'confirmed',
  'declined',
  'expired',               -- okul 12 saatte yanıt vermedi
  'cancelled_by_user',
  'cancelled_by_school',
  'cancelled_weather',     -- okul hava nedeniyle iptal etti (tam iade)
  'completed',
  'no_show'
);
create type claim_status as enum ('pending', 'approved', 'rejected');

-- ---------------------------------------------------------------------------
-- Kullanıcılar
-- ---------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  locale text not null default 'tr' check (locale in ('tr', 'en')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, locale)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    coalesce(nullif(new.raw_user_meta_data ->> 'locale', ''), 'tr')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------------------------
-- Katalog: sporlar, bölgeler, spotlar, markalar
-- ---------------------------------------------------------------------------
create table sports (
  slug text primary key check (slug ~ '^[a-z]+$'),
  name jsonb not null,
  beginner_guide jsonb not null default '{}',
  sort_order int not null default 0
);

create table regions (
  id uuid primary key default gen_random_uuid(),
  country_code char(2) not null default 'TR',
  slug text not null unique,
  name jsonb not null,
  sort_order int not null default 0
);

create table spots (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references regions (id),
  slug text not null unique,
  name jsonb not null,
  description jsonb not null default '{}',
  lat numeric(9, 6),
  lng numeric(9, 6),
  sports text[] not null default '{}',
  wind_directions text[] not null default '{}',
  season_months int[] not null default '{}',
  level text not null default 'all' check (level in ('beginner', 'intermediate', 'advanced', 'all')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index spots_region_idx on spots (region_id);

create table brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  logo_url text
);

-- ---------------------------------------------------------------------------
-- Okullar
-- ---------------------------------------------------------------------------
create table schools (
  id uuid primary key default gen_random_uuid(),
  spot_id uuid not null references spots (id),
  name text not null,
  slug text not null unique,
  description jsonb not null default '{}',
  website text,
  instagram text,
  phone text,
  email text,
  address text,
  lat numeric(9, 6),
  lng numeric(9, 6),
  cover_url text,
  status school_status not null default 'pending',
  timezone text not null default 'Europe/Istanbul',
  rating_avg numeric(2, 1) not null default 0,
  rating_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index schools_spot_idx on schools (spot_id) where status in ('verified', 'unclaimed');

create table school_members (
  school_id uuid not null references schools (id) on delete cascade,
  profile_id uuid not null references profiles (id) on delete cascade,
  role member_role not null default 'manager',
  created_at timestamptz not null default now(),
  primary key (school_id, profile_id)
);
create index school_members_profile_idx on school_members (profile_id);

create table school_sports (
  school_id uuid not null references schools (id) on delete cascade,
  sport text not null references sports (slug),
  primary key (school_id, sport)
);

create table school_brands (
  school_id uuid not null references schools (id) on delete cascade,
  brand_id uuid not null references brands (id),
  primary key (school_id, brand_id)
);

create table school_media (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools (id) on delete cascade,
  url text not null,
  kind text not null default 'image' check (kind in ('image', 'video')),
  caption jsonb not null default '{}',
  sort_order int not null default 0
);
create index school_media_school_idx on school_media (school_id, sort_order);

-- Eğitmenlerin hesabı yoktur; profilleri okul yönetir.
create table instructors (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools (id) on delete cascade,
  name text not null,
  bio jsonb not null default '{}',
  photo_url text,
  years_experience int check (years_experience between 0 and 60),
  languages text[] not null default '{}',
  sports text[] not null default '{}',
  accepts_private boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index instructors_school_idx on instructors (school_id) where is_active;

create table instructor_certifications (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references instructors (id) on delete cascade,
  issuer text not null,          -- IWO, VDWS, IKO, ISA ...
  level text,
  sport text references sports (slug),
  document_url text,
  verified boolean not null default false  -- yalnızca admin değiştirebilir (trigger)
);

-- ---------------------------------------------------------------------------
-- İptal politikaları: school_id NULL = platform varsayılanı (tek kayıt)
-- ---------------------------------------------------------------------------
create table cancellation_policies (
  id uuid primary key default gen_random_uuid(),
  school_id uuid unique references schools (id) on delete cascade,
  free_cancel_hours int not null check (free_cancel_hours between 0 and 72),
  late_cancel_refund_pct int not null check (late_cancel_refund_pct between 0 and 100),
  no_show_refund_pct int not null default 0 check (no_show_refund_pct between 0 and 100),
  weather_full_refund boolean not null default true,
  note jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
create unique index cancellation_policies_platform_default on cancellation_policies ((true)) where school_id is null;

-- ---------------------------------------------------------------------------
-- Hizmetler, envanter, takvim
-- ---------------------------------------------------------------------------
create table services (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools (id) on delete cascade,
  sport text not null references sports (slug),
  type service_type not null,
  title jsonb not null,
  description jsonb not null default '{}',
  duration_min int check (duration_min > 0),
  price numeric(10, 2) not null check (price >= 0),
  currency char(3) not null default 'TRY' check (currency in ('TRY', 'EUR', 'USD')),
  max_participants int not null default 1 check (max_participants > 0),
  -- Ürün kuralı: dersler anında onay, kiralama ve paketler talep usulü.
  booking_mode booking_mode not null generated always as (
    case when type in ('group_lesson', 'private_lesson') then 'instant'::booking_mode
         else 'request'::booking_mode end
  ) stored,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index services_school_idx on services (school_id) where is_active;

create table rental_items (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools (id) on delete cascade,
  sport text references sports (slug),
  category text not null check (category in ('board', 'sail', 'kite', 'wing', 'foil', 'harness', 'wetsuit', 'other')),
  size text,
  brand_id uuid references brands (id),
  quantity int not null default 1 check (quantity >= 0),
  is_active boolean not null default true
);
create index rental_items_school_idx on rental_items (school_id);

create table availability_slots (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools (id) on delete cascade,
  service_id uuid not null references services (id) on delete cascade,
  instructor_id uuid references instructors (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity int not null check (capacity > 0),
  booked_count int not null default 0,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (booked_count between 0 and capacity)
);
create index availability_slots_service_idx on availability_slots (service_id, starts_at);

-- ---------------------------------------------------------------------------
-- Rezervasyonlar (yalnızca SQL fonksiyonlarıyla yazılır)
-- ---------------------------------------------------------------------------
create table bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id),
  school_id uuid not null references schools (id),
  service_id uuid not null references services (id),
  instructor_id uuid references instructors (id),
  slot_id uuid references availability_slots (id),
  starts_at timestamptz not null,
  proposed_starts_at timestamptz,
  participants int not null check (participants > 0),
  status booking_status not null,
  total_price numeric(10, 2) not null,
  currency char(3) not null,
  payment_status text not null default 'pay_at_school',
  cancellation_snapshot jsonb not null,
  refund_pct int check (refund_pct between 0 and 100),
  note text,
  status_reason text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_user_idx on bookings (user_id, starts_at desc);
create index bookings_school_status_idx on bookings (school_id, status, starts_at);
create index bookings_expiry_idx on bookings (expires_at) where status = 'requested';

create table booking_items (
  booking_id uuid not null references bookings (id) on delete cascade,
  rental_item_id uuid not null references rental_items (id),
  quantity int not null check (quantity > 0),
  primary key (booking_id, rental_item_id)
);

create table booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references bookings (id) on delete cascade,
  from_status booking_status,
  to_status booking_status not null,
  actor_id uuid,
  reason text,
  created_at timestamptz not null default now()
);
create index booking_events_booking_idx on booking_events (booking_id, created_at);

-- ---------------------------------------------------------------------------
-- Yorumlar, favoriler, sahiplenme, bildirimler
-- ---------------------------------------------------------------------------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings (id),
  user_id uuid not null references profiles (id),
  school_id uuid not null references schools (id),
  instructor_id uuid references instructors (id),
  rating smallint not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 2000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index reviews_school_idx on reviews (school_id, created_at desc) where not is_hidden;

create table favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  school_id uuid references schools (id) on delete cascade,
  instructor_id uuid references instructors (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((school_id is null) <> (instructor_id is null)),
  unique (user_id, school_id),
  unique (user_id, instructor_id)
);

create table claim_requests (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references schools (id) on delete cascade,
  profile_id uuid not null references profiles (id) on delete cascade,
  message text,
  status claim_status not null default 'pending',
  reviewed_by uuid references profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index claim_requests_one_pending on claim_requests (school_id, profile_id) where status = 'pending';

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);

create table push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  token text not null unique,
  platform text not null check (platform in ('ios', 'android', 'web')),
  created_at timestamptz not null default now()
);
