-- =============================================================================
-- OBSCURA — Phase 2 Initial Database Schema & Row Level Security (RLS)
-- Apply via Supabase SQL Editor or `supabase db push`
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Shared trigger function: auto-update updated_at timestamps
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. profiles (1:1 with auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'freelancer' check (role in ('freelancer', 'client')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically provision a profile row on auth.users sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. projects
-- -----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) >= 2 and char_length(name) <= 180),
  original_request text not null default '',
  source_file_name text,
  status text not null default 'draft' check (status in ('draft', 'in_review', 'aligned', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_projects_owner_updated
  on public.projects (owner_id, updated_at desc);

create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. project_briefs (current editable brief per project)
-- -----------------------------------------------------------------------------
create table if not exists public.project_briefs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled Project Brief' check (char_length(trim(title)) >= 1),
  sections jsonb not null default '[]'::jsonb,
  current_version integer not null default 1 check (current_version >= 1),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_project_briefs_owner
  on public.project_briefs (owner_id);

create trigger trg_project_briefs_updated_at
  before update on public.project_briefs
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. brief_versions (immutable snapshots)
-- -----------------------------------------------------------------------------
create table if not exists public.brief_versions (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null references public.project_briefs (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  title text not null,
  sections jsonb not null default '[]'::jsonb,
  change_note text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  unique (brief_id, version_number)
);

create index if not exists idx_brief_versions_project_created
  on public.brief_versions (project_id, version_number desc);

-- -----------------------------------------------------------------------------
-- 5. decisions
-- -----------------------------------------------------------------------------
create table if not exists public.decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  decision_type text not null check (decision_type in ('decision', 'approval', 'scope_change')),
  title text not null check (char_length(trim(title)) >= 2),
  summary text not null default '',
  status text not null default 'open' check (status in ('open', 'approved', 'rejected')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_decisions_project_created
  on public.decisions (project_id, created_at desc);

create trigger trg_decisions_updated_at
  before update on public.decisions
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 6. project_history (append-only chronological timeline)
-- -----------------------------------------------------------------------------
create table if not exists public.project_history (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null check (
    event_type in ('project_created', 'brief_saved', 'decision', 'approval', 'scope_change')
  ),
  title text not null,
  summary text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_project_history_project_created
  on public.project_history (project_id, created_at desc);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Every table strictly restricts access to the authenticated owner (auth.uid()).
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_briefs enable row level security;
alter table public.brief_versions enable row level security;
alter table public.decisions enable row level security;
alter table public.project_history enable row level security;

-- profiles
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- projects
create policy "projects_select_own" on public.projects
  for select using (auth.uid() = owner_id);
create policy "projects_insert_own" on public.projects
  for insert with check (auth.uid() = owner_id);
create policy "projects_update_own" on public.projects
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "projects_delete_own" on public.projects
  for delete using (auth.uid() = owner_id);

-- project_briefs (verify both owner_id and parent project ownership)
create policy "project_briefs_select_own" on public.project_briefs
  for select using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = project_briefs.project_id and p.owner_id = auth.uid()
    )
  );
create policy "project_briefs_insert_own" on public.project_briefs
  for insert with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = project_briefs.project_id and p.owner_id = auth.uid()
    )
  );
create policy "project_briefs_update_own" on public.project_briefs
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "project_briefs_delete_own" on public.project_briefs
  for delete using (auth.uid() = owner_id);

-- brief_versions (immutable snapshots: select + insert own only)
create policy "brief_versions_select_own" on public.brief_versions
  for select using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = brief_versions.project_id and p.owner_id = auth.uid()
    )
  );
create policy "brief_versions_insert_own" on public.brief_versions
  for insert with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = brief_versions.project_id and p.owner_id = auth.uid()
    )
  );

-- decisions
create policy "decisions_select_own" on public.decisions
  for select using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = decisions.project_id and p.owner_id = auth.uid()
    )
  );
create policy "decisions_insert_own" on public.decisions
  for insert with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = decisions.project_id and p.owner_id = auth.uid()
    )
  );
create policy "decisions_update_own" on public.decisions
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "decisions_delete_own" on public.decisions
  for delete using (auth.uid() = owner_id);

-- project_history (append-only: select + insert own only)
create policy "project_history_select_own" on public.project_history
  for select using (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = project_history.project_id and p.owner_id = auth.uid()
    )
  );
create policy "project_history_insert_own" on public.project_history
  for insert with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.projects p
      where p.id = project_history.project_id and p.owner_id = auth.uid()
    )
  );
