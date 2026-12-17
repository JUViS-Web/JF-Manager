-- Wettbewerbsmanagement: mandantenfähige Tabellen mit RLS.
create table if not exists public.jf_competitions (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 title text not null check (length(trim(title)) between 1 and 180),
 competition_date date,
 location text,
 category text,
 notes text,
 status text not null default 'planned' check (status in ('planned','completed','cancelled')),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.jf_competition_teams (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 competition_id uuid not null references public.jf_competitions(id) on delete cascade,
 name text not null check (length(trim(name)) between 1 and 120),
 category text,
 notes text,
 created_at timestamptz not null default now(),
 unique (competition_id,name)
);
create table if not exists public.jf_competition_team_members (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 team_id uuid not null references public.jf_competition_teams(id) on delete cascade,
 member_id uuid not null references public.members(id) on delete cascade,
 role text,
 unique(team_id,member_id)
);
create table if not exists public.jf_competition_disciplines (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 competition_id uuid not null references public.jf_competitions(id) on delete cascade,
 name text not null check (length(trim(name)) between 1 and 160),
 scoring_type text not null default 'points' check (scoring_type in ('points','time','distance','custom')),
 unit text,
 sort_order integer not null default 0,
 notes text,
 created_at timestamptz not null default now(),
 unique(competition_id,name)
);
create table if not exists public.jf_competition_results (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 competition_id uuid not null references public.jf_competitions(id) on delete cascade,
 team_id uuid not null references public.jf_competition_teams(id) on delete cascade,
 discipline_id uuid not null references public.jf_competition_disciplines(id) on delete cascade,
 result_value numeric(12,3),
 result_text text,
 placement integer check (placement is null or placement > 0),
 notes text,
 recorded_at timestamptz not null default now(),
 created_by uuid references auth.users(id) on delete set null,
 unique(team_id,discipline_id)
);
do $$
declare t text;
begin
 foreach t in array array['jf_competitions','jf_competition_teams','jf_competition_team_members','jf_competition_disciplines','jf_competition_results'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('create policy %I on public.%I for all using (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array[''admin'',''leader'',''jf_wart'',''jf_stellvertreter'',''betreuer'']::text[])) with check (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array[''admin'',''leader'',''jf_wart'',''jf_stellvertreter'',''betreuer'']::text[]))',t||'_tenant_staff_access',t);
 end loop;
end $$;
create index if not exists jf_competitions_org_date_idx on public.jf_competitions(organization_id,competition_date desc);
create index if not exists jf_competition_teams_comp_idx on public.jf_competition_teams(organization_id,competition_id);
create index if not exists jf_competition_disciplines_comp_idx on public.jf_competition_disciplines(organization_id,competition_id);
create index if not exists jf_competition_results_comp_idx on public.jf_competition_results(organization_id,competition_id,placement);
