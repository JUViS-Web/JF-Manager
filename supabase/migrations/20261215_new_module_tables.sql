create table if not exists public.jf_inventory_items (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 service_year_id uuid null references public.service_years(id) on delete set null,
 name text not null check (length(trim(name)) between 1 and 180),
 category text,
 inventory_number text,
 quantity integer not null default 1 check (quantity >= 0),
 condition text not null default 'good' check (condition in ('good','worn','defective','retired')),
 storage_location text,
 next_inspection date,
 notes text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.jf_maintenance_records (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 service_year_id uuid null references public.service_years(id) on delete set null,
 inventory_item_id uuid null references public.jf_inventory_items(id) on delete set null,
 title text not null check (length(trim(title)) between 1 and 180),
 inspection_date date,
 due_date date,
 status text not null default 'planned' check (status in ('planned','completed','defect')),
 notes text,
 performed_by text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.jf_inventory_items enable row level security;
alter table public.jf_maintenance_records enable row level security;
create policy "JF Manager inventory tenant staff access" on public.jf_inventory_items for all
 using (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]))
 with check (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]));
create policy "JF Manager maintenance tenant staff access" on public.jf_maintenance_records for all
 using (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]))
 with check (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]));
create index if not exists jf_inventory_items_org_idx on public.jf_inventory_items(organization_id, created_at desc);
create index if not exists jf_maintenance_records_org_due_idx on public.jf_maintenance_records(organization_id, due_date);
