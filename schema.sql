begin;
create table public.officers (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.care_records (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100),
  phone text not null default '' check (length(phone) <= 40),
  owner text not null default '' check (length(owner) <= 100),
  deadline date, starts date, ends date,
  state text not null default '준비 중' check (state in ('준비 중', '연락 완료', '전달 완료')),
  notes text not null default '' check (length(notes) <= 2000),
  version integer not null default 1,
  check (ends >= starts)
);
alter table public.officers enable row level security;
alter table public.care_records enable row level security;
revoke all on public.officers, public.care_records from public, anon, authenticated;
grant select on public.officers to authenticated;
grant select, insert, update on public.care_records to authenticated;
create policy own_membership on public.officers for select to authenticated using (user_id = (select auth.uid()));
create policy officers_read on public.care_records for select to authenticated
  using (exists (select 1 from public.officers where user_id = (select auth.uid())));
create policy officers_add on public.care_records for insert to authenticated
  with check (exists (select 1 from public.officers where user_id = (select auth.uid())));
create policy officers_edit on public.care_records for update to authenticated
  using (exists (select 1 from public.officers where user_id = (select auth.uid())))
  with check (exists (select 1 from public.officers where user_id = (select auth.uid())));
create function public.bump_care_version() returns trigger language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  return new;
end;
$$;
create trigger bump_care_version before update on public.care_records
  for each row execute function public.bump_care_version();
alter publication supabase_realtime add table public.care_records;
commit;
