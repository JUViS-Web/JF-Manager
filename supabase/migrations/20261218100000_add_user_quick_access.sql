create table if not exists public.jf_user_quick_access (
  organization_id uuid not null default private.current_organization_id()
    references public.jf_platform_organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (organization_id, user_id),
  constraint jf_user_quick_access_items_array check (jsonb_typeof(items) = 'array')
);

alter table public.jf_user_quick_access enable row level security;

drop policy if exists jf_user_quick_access_own_settings on public.jf_user_quick_access;
create policy jf_user_quick_access_own_settings
on public.jf_user_quick_access
for all to authenticated
using (
  user_id = (select auth.uid())
  and organization_id = (select private.current_organization_id())
)
with check (
  user_id = (select auth.uid())
  and organization_id = (select private.current_organization_id())
);

create index if not exists jf_user_quick_access_user_idx
  on public.jf_user_quick_access(user_id);