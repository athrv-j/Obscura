-- =============================================================================
-- OBSCURA — Phase 4 Expectation Multiverse Tables & Row Level Security (RLS)
-- Apply via Supabase SQL Editor after 0002_brief_analyses.sql
-- =============================================================================

create table if not exists public.multiverse_runs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  source_brief text not null,
  provider text not null,
  model text not null,
  comparison_summary text not null default '',
  key_differences jsonb not null default '[]'::jsonb,
  interpretations jsonb not null default '[]'::jsonb,
  selected_interpretation_id text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_multiverse_runs_project_created
  on public.multiverse_runs (project_id, created_at desc);

create trigger trg_multiverse_runs_updated_at
  before update on public.multiverse_runs
  for each row execute function public.set_updated_at();

create table if not exists public.multiverse_assumption_decisions (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.multiverse_runs (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  interpretation_id text not null,
  assumption_text text not null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected', 'needs_clarification')),
  comment text not null default '',
  updated_at timestamptz not null default timezone('utc', now()),
  unique (run_id, interpretation_id, assumption_text)
);

create index if not exists idx_multiverse_decisions_run
  on public.multiverse_assumption_decisions (run_id);

create trigger trg_multiverse_decisions_updated_at
  before update on public.multiverse_assumption_decisions
  for each row execute function public.set_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================

alter table public.multiverse_runs enable row level security;
alter table public.multiverse_assumption_decisions enable row level security;

create policy "multiverse_runs_select_own" on public.multiverse_runs
  for select using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = multiverse_runs.project_id and p.owner_id = auth.uid()
    )
  );

create policy "multiverse_runs_insert_own" on public.multiverse_runs
  for insert with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = multiverse_runs.project_id and p.owner_id = auth.uid()
    )
  );

create policy "multiverse_runs_update_own" on public.multiverse_runs
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "multiverse_runs_delete_own" on public.multiverse_runs
  for delete using (auth.uid() = owner_id);

create policy "multiverse_decisions_select_own" on public.multiverse_assumption_decisions
  for select using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = multiverse_assumption_decisions.project_id and p.owner_id = auth.uid()
    )
  );

create policy "multiverse_decisions_insert_own" on public.multiverse_assumption_decisions
  for insert with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = multiverse_assumption_decisions.project_id and p.owner_id = auth.uid()
    )
  );

create policy "multiverse_decisions_update_own" on public.multiverse_assumption_decisions
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
