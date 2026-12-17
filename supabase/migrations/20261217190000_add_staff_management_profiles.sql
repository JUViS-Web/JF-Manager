create table if not exists public.jf_staff_profiles (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id() references public.jf_platform_organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 function_title text,
 responsibilities text,
 qualifications text[] not null default '{}'::text[],
 courses text[] not null default '{}'::text[],
 task_areas text[] not null default '{}'::text[],
 notes text,
 updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (organization_id,user_id)
);
alter table public.jf_staff_profiles enable row level security;
drop policy if exists jf_staff_profiles_tenant_staff_access on public.jf_staff_profiles;
create policy jf_staff_profiles_tenant_staff_access on public.jf_staff_profiles
 for all to authenticated
 using (organization_id = (select private.current_organization_id())
   and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]))
 with check (organization_id = (select private.current_organization_id())
   and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]));
create index if not exists jf_staff_profiles_org_idx on public.jf_staff_profiles(organization_id);
create index if not exists jf_staff_profiles_user_idx on public.jf_staff_profiles(user_id);