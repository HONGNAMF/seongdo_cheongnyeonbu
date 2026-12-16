create table public.portal_home_event_order (
  id integer primary key check (id = 1),
  event_ids uuid[] not null default '{}' check (cardinality(event_ids) <= 2000),
  version integer not null default 1
);
insert into public.portal_home_event_order(id) values(1);
alter table public.portal_home_event_order enable row level security;
revoke all on public.portal_home_event_order from public, anon, authenticated;
grant select on public.portal_home_event_order to anon, authenticated;
grant update (event_ids) on public.portal_home_event_order to anon, authenticated;
create policy home_event_order_read on public.portal_home_event_order for select to anon, authenticated using (true);
create policy home_event_order_update on public.portal_home_event_order for update to anon, authenticated using (true) with check (true);
create trigger portal_home_event_order_version before update on public.portal_home_event_order
for each row execute function public.bump_care_version();
alter publication supabase_realtime add table public.portal_home_event_order;