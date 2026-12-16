create table public.portal_contact_tables (
  item_id uuid primary key references public.portal_items(id) on delete restrict,
  entries jsonb not null default '[]'::jsonb
    check (jsonb_typeof(entries) = 'array' and jsonb_array_length(entries) <= 100 and octet_length(entries::text) <= 100000),
  version integer not null default 1
);
alter table public.portal_contact_tables enable row level security;
revoke all on public.portal_contact_tables from public, anon, authenticated;
grant select, insert, update, delete on public.portal_contact_tables to authenticated;
create policy contact_tables_officer_access on public.portal_contact_tables for all to authenticated
using ((select public.portal_is_officer())) with check ((select public.portal_is_officer()));
create trigger portal_contact_tables_version before update on public.portal_contact_tables
for each row execute function public.bump_care_version();