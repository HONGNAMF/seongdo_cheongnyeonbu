alter table public.portal_contact_tables add column is_public boolean not null default false;
grant select, insert, update, delete on public.portal_contact_tables to anon;
create policy public_detail_tables on public.portal_contact_tables
for all to anon, authenticated using (is_public) with check (is_public);