-- JALRAKSH AI - Phase 2 Additive Schema Migration
-- Safe to re-run (uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS).
-- Does NOT delete or overwrite existing Phase 1 tables or rows.

create table if not exists public.lakes (
  id                    text primary key,
  name                  text not null,
  alternate_names       text[] not null default '{}',
  official_lake_id      text,
  mandal_district       text not null,
  basin_zone            text,
  lat                   double precision not null check (lat between 16 and 19.5),
  lng                   double precision not null check (lng between 77 and 80.5),
  bbox                  double precision[] not null,
  notified_status       text not null default 'Pending Verification' check (notified_status in (
                          'Notified','Preliminary Notification','Unnotified','Pending Verification')),
  ftl_elevation_m       double precision,
  official_area_ha      double precision,
  source_url            text check (source_url is null or source_url ~ '^https://'),
  source_organisation   text not null,
  retrieved_at          timestamptz not null default now(),
  verification_status   text not null default 'Needs Source Verification' check (verification_status in (
                          'Needs Source Verification','Partially Verified','Officially Verified')),
  notes                 text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint verified_lake_needs_source check (
    verification_status != 'Officially Verified' or source_url is not null
  )
);

create table if not exists public.water_spread_observations (
  id                       text primary key,
  lake_id                  text not null references public.lakes(id) on delete restrict,
  scene_id                 text not null,
  satellite_source         text not null,
  acquisition_date         date not null,
  cloud_cover_pct          double precision check (cloud_cover_pct between 0 and 100),
  valid_pixel_pct          double precision check (valid_pixel_pct between 0 and 100),
  index_type               text not null check (index_type in ('NDWI','MNDWI','SAR_VV')),
  threshold_value          double precision not null,
  estimated_water_area_ha  double precision not null check (estimated_water_area_ha >= 0),
  methodology              text not null,
  processing_info          text not null,
  source_url               text not null check (source_url ~ '^https://'),
  retrieved_at             timestamptz not null default now(),
  created_at               timestamptz not null default now(),
  unique (lake_id, scene_id, index_type)
);
create index if not exists water_spread_lake_date_idx on public.water_spread_observations (lake_id, acquisition_date desc);

create table if not exists public.pipeline_runs (
  id                 bigserial primary key,
  pipeline_name      text not null,
  status             text not null check (status in ('success','partial','failed')),
  started_at         timestamptz not null,
  finished_at        timestamptz not null default now(),
  records_processed  integer not null default 0,
  notes              text
);
create index if not exists pipeline_runs_name_idx on public.pipeline_runs (pipeline_name, finished_at desc);

alter table public.alerts add column if not exists affected_area_ha double precision;
alter table public.alerts add column if not exists observation_start_date date;
alter table public.alerts add column if not exists observation_end_date date;
alter table public.alerts add column if not exists methodology text;

drop trigger if exists lakes_touch on public.lakes;
create trigger lakes_touch before update on public.lakes
  for each row execute function public.touch_updated_at();

alter table public.lakes                     enable row level security;
alter table public.water_spread_observations enable row level security;
alter table public.pipeline_runs             enable row level security;

revoke all on public.lakes                     from anon, authenticated;
revoke all on public.water_spread_observations from anon, authenticated;
revoke all on public.pipeline_runs             from anon, authenticated;
