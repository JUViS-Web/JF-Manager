create table if not exists public.jf_training_plans (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 training_year text not null check (length(trim(training_year)) between 1 and 40),
 title text not null check (length(trim(title)) between 1 and 180),
 learning_goals text,
 materials_url text,
 materials_notes text,
 repetition_plan text,
 next_review_on date,
 status text not null default 'planned' check (status in ('planned','active','completed')),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.jf_training_progress (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 training_plan_id uuid not null references public.jf_training_plans(id) on delete cascade,
 group_name text not null check (length(trim(group_name)) between 1 and 120),
 progress_percent integer not null default 0 check (progress_percent between 0 and 100),
 status text not null default 'planned' check (status in ('planned','active','completed','needs_repeat')),
 notes text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(training_plan_id, group_name)
);
alter table public.jf_training_plans enable row level security;
alter table public.jf_training_progress enable row level security;
create policy "JF Manager training plans tenant staff access" on public.jf_training_plans for all
 using (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]))
 with check (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]));
create policy "JF Manager training progress tenant staff access" on public.jf_training_progress for all
 using (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]))
 with check (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]));
create index if not exists jf_training_plans_org_year_idx on public.jf_training_plans(organization_id, training_year desc);
create index if not exists jf_training_progress_org_plan_idx on public.jf_training_progress(organization_id, training_plan_id);
