create table if not exists poi (
  id text primary key,
  name text not null,
  city text not null,
  category text not null,
  address text not null,
  lat double precision not null,
  lng double precision not null,
  avg_cost integer not null default 0,
  duration_min integer not null,
  tags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists itineraries (
  id text primary key,
  cache_key text not null unique,
  city text not null,
  date date not null,
  params jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists saved_itineraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  itinerary_id text not null references itineraries(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists itineraries_city_date_idx on itineraries(city, date desc);
create index if not exists saved_itineraries_user_idx on saved_itineraries(user_id, created_at desc);
