-- =============================================================================
-- OBSCURA — Phase 3 Brief Analyses Table & Row Level Security (RLS)
-- Apply via Supabase SQL Editor after 0001_initial_schema.sql
-- =============================================================================

create table if not exists public.brief_analyses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  original_brief text not null,
  provider text not null,
  model text not null,
  summary text not null default '',
  findings jsonb not null default '[]'::jsonb,
  ambiguities jsonb not null default '[]'::jsonb,
  questions jsonb not null default '[]'::jsonb,
  generated_brief jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_brief_analyses_project_created
  on public.brief_analyses (project_id, created_at desc);

alter table public.brief_analyses enable row level security;

create policy "brief_analyses_select_own" on public.brief_analyses
  for select using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = brief_analyses.project_id and p.owner_id = auth.uid()
    )
  );

create policy "brief_analyses_insert_own" on public.brief_analyses
  for insert with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = brief_analyses.project_id and p.owner_id = auth.uid()
    )
  );

create policy "brief_analyses_delete_own" on public.brief_analyses
  for delete using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = brief_analyses.project_id and p.owner_id = auth.uid()
    )
  );
