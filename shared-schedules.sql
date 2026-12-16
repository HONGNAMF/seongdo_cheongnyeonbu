create table public.shared_schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 120),
  event_date date not null,
  notes text not null default '' check (length(notes) <= 1000),
  version integer not null default 1
);
alter table public.shared_schedules enable row level security;
revoke all on public.shared_schedules from public, anon, authenticated;
grant select on public.shared_schedules to anon, authenticated;
grant insert (title,event_date,notes), update (title,event_date,notes) on public.shared_schedules to anon, authenticated;
create policy schedule_read on public.shared_schedules for select to anon, authenticated using (true);
create policy schedule_add on public.shared_schedules for insert to anon, authenticated with check (true);
create policy schedule_edit on public.shared_schedules for update to anon, authenticated using (true) with check (true);
create trigger bump_schedule_version before update on public.shared_schedules
for each row execute function public.bump_care_version();
alter publication supabase_realtime add table public.shared_schedules;
