-- Verwaltung und Finanzen: mandantenfähige Kassen, Buchungen, Beiträge und Dokumente.
create table if not exists public.jf_cashbooks (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 name text not null check(length(trim(name)) between 1 and 120),
 description text,
 opening_balance numeric(12,2) not null default 0,
 fiscal_year integer not null default extract(year from current_date)::integer,
 is_active boolean not null default true,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.jf_finance_transactions (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 cashbook_id uuid not null references public.jf_cashbooks(id) on delete cascade,
 transaction_type text not null check(transaction_type in ('income','expense')),
 amount numeric(12,2) not null check(amount > 0),
 booking_date date not null default current_date,
 title text not null check(length(trim(title)) between 1 and 180),
 category text,
 event_name text,
 reference_number text,
 notes text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.jf_finance_budgets (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 fiscal_year integer not null,
 name text not null check(length(trim(name)) between 1 and 140),
 amount numeric(12,2) not null check(amount >= 0),
 notes text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 unique(organization_id,fiscal_year,name)
);
create table if not exists public.jf_event_contributions (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 event_name text not null check(length(trim(event_name)) between 1 and 180),
 member_id uuid references public.members(id) on delete set null,
 participant_name text,
 amount numeric(12,2) not null check(amount >= 0),
 due_date date,
 paid_amount numeric(12,2) not null default 0 check(paid_amount >= 0),
 payment_status text not null default 'open' check(payment_status in ('open','partial','paid','waived')),
 notes text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.jf_finance_documents (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null default private.current_organization_id(),
 title text not null check(length(trim(title)) between 1 and 180),
 document_group text not null default 'general',
 storage_path text not null,
 member_id uuid references public.members(id) on delete set null,
 description text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
do $$ declare t text; begin
 foreach t in array array['jf_cashbooks','jf_finance_transactions','jf_finance_budgets','jf_event_contributions','jf_finance_documents'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('create policy %I on public.%I for all using (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array[''admin'',''leader'',''jf_wart'',''jf_stellvertreter'',''betreuer'']::text[])) with check (organization_id = (select private.current_organization_id()) and current_juvis_role() = any(array[''admin'',''leader'',''jf_wart'',''jf_stellvertreter'',''betreuer'']::text[]))',t||'_tenant_staff_access',t);
 end loop;
end $$;
create index if not exists jf_finance_transactions_cashbook_date_idx on public.jf_finance_transactions(organization_id,cashbook_id,booking_date desc);
create index if not exists jf_finance_budgets_year_idx on public.jf_finance_budgets(organization_id,fiscal_year);
create index if not exists jf_event_contributions_event_idx on public.jf_event_contributions(organization_id,event_name,payment_status);
create index if not exists jf_finance_documents_group_idx on public.jf_finance_documents(organization_id,document_group,created_at desc);
insert into storage.buckets(id,name,public) values('jf-finance-documents','jf-finance-documents',false) on conflict(id) do nothing;
create policy "jf_finance_documents_tenant_read" on storage.objects for select using (bucket_id='jf-finance-documents' and (storage.foldername(name))[1]=private.current_organization_id()::text);
create policy "jf_finance_documents_tenant_insert" on storage.objects for insert with check (bucket_id='jf-finance-documents' and (storage.foldername(name))[1]=private.current_organization_id()::text and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]));
create policy "jf_finance_documents_tenant_delete" on storage.objects for delete using (bucket_id='jf-finance-documents' and (storage.foldername(name))[1]=private.current_organization_id()::text and current_juvis_role() = any(array['admin','leader','jf_wart','jf_stellvertreter','betreuer']::text[]));
