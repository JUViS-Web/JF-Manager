create table if not exists public.jf_tasks (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 title text not null check (length(trim(title)) between 1 and 180),
 description text,
 status text not null default 'open' check (status in ('open','in_progress','done','cancelled')),
 priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
 due_date date,
 assigned_user_ids uuid[] not null default '{}'::uuid[],
 event_id uuid references public.events(id) on delete set null,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.jf_tasks enable row level security;
create policy "JF Manager tasks tenant staff access" on public.jf_tasks for all
 using (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]))
 with check (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]));
create index if not exists jf_tasks_org_due_idx on public.jf_tasks(organization_id,due_date);
create index if not exists jf_tasks_org_status_idx on public.jf_tasks(organization_id,status);
