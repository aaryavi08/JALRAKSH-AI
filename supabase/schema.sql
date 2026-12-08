-- JALRAKSH AI — Supabase schema (Phase 1)
-- Run once in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to re-run (uses IF NOT EXISTS / OR REPLACE).
--
-- SECURITY MODEL
--   Row Level Security (RLS) is ENABLED on every table and NO policies are created, and all privileges
--   are revoked from the public 'anon' and 'authenticated' roles. The browser therefore can never read
--   or write these tables directly. Only the Vercel server, using the server-side service-role/secret
--   key, can access them — and the server enforces the admin token for every write.

create table if not exists public.observations (
  id                    text primary key,
  lake_id               text not null,
  lake_name             text not null,
  location_description  text not null check (char_length(location_description) between 3 and 300),
  lat                   double precision not null check (lat between 16 and 19.5),
  lng                   double precision not null check (lng between 77 and 80.5),
  observation_date      date not null,
  change_category       text not null check (change_category in (
                          'New construction','Built-up expansion','Vegetation loss',
                          'Water spread reduction','FTL buffer change','Land-use conversion')),
  classification        text not null check (classification in (
                          'Detected land-use change','Potential encroachment',
                          'Officially documented encroachment','Verified encroachment')),
  confidence_level      text not null check (confidence_level in ('High','Moderate','Low')),
  supporting_source     text not null check (char_length(supporting_source) <= 400),
  evidence_summary      text not null check (char_length(evidence_summary) <= 2200),
  satellite_reference   text,
  source_url            text check (source_url is null or source_url ~ '^https://'),
  citation_status       text not null default 'needs_citation' check (citation_status in ('cited','needs_citation')),
  verification_status   text not null check (verification_status in (
                          'Unverified Observation','Under Technical Review','Officially Documented','Verified')),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  -- Database-level evidence rule: official/verified claims must carry a source link.
  constraint official_claims_need_source check (
    (classification not in ('Officially documented encroachment','Verified encroachment')
       and verification_status not in ('Officially Documented','Verified'))
    or source_url is not null
  )
);
create index if not exists observations_lake_idx on public.observations (lake_id);
create index if not exists observations_created_idx on public.observations (created_at desc);

create table if not exists public.alerts (
  id                    text primary key,
  lake_id               text not null,
  lake_name             text not null,
  location              text not null,
  detection_date        date not null,
  category              text not null,
  title                 text not null,
  evidence              text not null,
  satellite_image_ref   text,
  source                text not null,
  source_url            text check (source_url is null or source_url ~ '^https://'),
  citation_status       text not null default 'needs_citation' check (citation_status in ('cited','needs_citation')),
  confidence_level      text not null check (confidence_level in ('High','Moderate','Preliminary')),
  verification_status   text not null check (verification_status in (
                          'Unverified Observation','Under Technical Review','Officially Documented','Verified')),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create table if not exists public.lake_boundaries (
  lake_id           text primary key,
  source_type       text not null check (source_type in ('official_ftl_geojson','osm_verified','bbox_fallback')),
  source_label      text not null,
  source_url        text check (source_url is null or source_url ~ '^https://'),
  is_official_ftl   boolean not null default false,
  osm_id            text,
  geojson           jsonb not null,
  uploaded_at       timestamptz not null default now(),
  -- An "official FTL" boundary must cite its publication.
  constraint official_boundary_needs_source check (is_official_ftl = false or source_url is not null)
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists observations_touch on public.observations;
create trigger observations_touch before update on public.observations
  for each row execute function public.touch_updated_at();
drop trigger if exists alerts_touch on public.alerts;
create trigger alerts_touch before update on public.alerts
  for each row execute function public.touch_updated_at();

-- Lock the tables down: RLS on, no policies, no grants to public roles.
alter table public.observations    enable row level security;
alter table public.alerts          enable row level security;
alter table public.lake_boundaries enable row level security;

revoke all on public.observations    from anon, authenticated;
revoke all on public.alerts          from anon, authenticated;
revoke all on public.lake_boundaries from anon, authenticated;
