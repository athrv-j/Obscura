-- =============================================================================
-- OBSCURA — Phase 5 Silent Assumption Detector Tables & RLS
-- Apply via Supabase SQL Editor after 0003_expectation_multiverse.sql
-- =============================================================================

create table if not exists public.silent_assumptions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  category text not null,
  explanation text not null,
  source_phrase text,
  why_assumed text not null default '',
  basis text not null check (basis in ('explicit', 'inferred')),
  consequences_if_wrong text not null default '',
  priority text not null check (priority in ('Critical', 'High', 'Medium', 'Low')),
  clarification_question text not null default '',
  status text not null default 'unresolved'
    check (status in ('unresolved', 'accepted', 'rejected', 'needs_clarification')),
  comment text not null default '',
  provider text not null,
  model text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_silent_assumptions_project_created
  on public.silent_assumptions (project_id, created_at desc);

create trigger trg_silent_assumptions_updated_at
  before update on public.silent_assumptions
  for each row execute function public.set_updated_at();

create table if not exists public.assumption_decision_history (
  id uuid primary key default gen_random_uuid(),
  assumption_id uuid not null references public.silent_assumptions (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  previous_status text not null,
  new_status text not null
    check (new_status in ('unresolved', 'accepted', 'rejected', 'needs_clarification')),
  comment text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_assumption_history_assumption
  on public.assumption_decision_history (assumption_id, created_at desc);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================

alter table public.silent_assumptions enable row level security;
alter table public.assumption_decision_history enable row level security;

create policy "silent_assumptions_select_own" on public.silent_assumptions
  for select using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = silent_assumptions.project_id and p.owner_id = auth.uid()
    )
  );

create policy "silent_assumptions_insert_own" on public.silent_assumptions
  for insert with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = silent_assumptions.project_id and p.owner_id = auth.uid()
    )
  );

create policy "silent_assumptions_update_own" on public.silent_assumptions
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "silent_assumptions_delete_own" on public.silent_assumptions
  for delete using (auth.uid() = owner_id);

create policy "assumption_history_select_own" on public.assumption_decision_history
  for select using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = assumption_decision_history.project_id and p.owner_id = auth.uid()
    )
  );

create policy "assumption_history_insert_own" on public.assumption_decision_history
  for insert with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = assumption_decision_history.project_id and p.owner_id = auth.uid()
    )
  );
