-- Give shared calendar events a stable category without duplicating event records.
alter table public.events
  add column if not exists calendar_category text not null default 'service';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'events_calendar_category_check'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_calendar_category_check
      check (calendar_category in ('service','event'));
  end if;
end $$;

create index if not exists events_org_calendar_category_starts_idx
  on public.events (organization_id, calendar_category, starts_at)
  where cancelled_at is null;
