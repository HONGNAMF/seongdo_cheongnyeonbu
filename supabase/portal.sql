create table public.portal_admins (
  user_id uuid primary key references public.officers(user_id) on delete cascade
);
alter table public.portal_admins enable row level security;
revoke all on public.portal_admins from public, anon, authenticated;
grant select on public.portal_admins to authenticated;
create policy admin_self on public.portal_admins for select to authenticated using (user_id = (select auth.uid()));

create function public.portal_is_officer() returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.officers where user_id = (select auth.uid()));
$$;
create function public.portal_is_admin() returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.portal_admins where user_id = (select auth.uid()));
$$;
revoke all on function public.portal_is_officer(), public.portal_is_admin() from public, anon;
grant execute on function public.portal_is_officer(), public.portal_is_admin() to authenticated;

grant insert, delete on public.officers to authenticated;
create policy portal_admin_list on public.officers for select to authenticated using ((select public.portal_is_admin()));
create policy portal_admin_grant on public.officers for insert to authenticated with check ((select public.portal_is_admin()));
create policy portal_admin_revoke on public.officers for delete to authenticated
  using ((select public.portal_is_admin()) and user_id <> (select auth.uid()));

create table public.portal_items (
  id uuid primary key default gen_random_uuid(),
  source_id text unique,
  parent_id uuid references public.portal_items(id) on delete restrict,
  kind text not null check (kind in ('주요 행사','회의록','일반 업무','메모')),
  title text not null check (length(trim(title)) between 1 and 200),
  event_date date,
  deadline date,
  owner text not null default '',
  notes text not null default '',
  cost bigint check (cost >= 0),
  done boolean not null default false,
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object'),
  version integer not null default 1
);
create index portal_items_parent_idx on public.portal_items(parent_id);
create table public.portal_files (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references public.portal_items(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 255),
  path text unique check (path like 'files/%'),
  link text check (link ~ '^https?://'),
  check ((path is null) <> (link is null))
);
create index portal_files_item_idx on public.portal_files(item_id);
create table public.portal_design (
  id integer primary key default 1 check (id = 1),
  title text not null default '성도교회 2027 청년부' check (length(trim(title)) between 1 and 80),
  intro text not null default '일정과 준비 업무를 함께 관리합니다.' check (length(intro) <= 200),
  background text not null default '#f8f5ec' check (background ~ '^#[0-9a-fA-F]{6}$'),
  accent text not null default '#245541' check (accent ~ '^#[0-9a-fA-F]{6}$'),
  mode text not null default 'default' check (mode in ('default','solid','photo')),
  banner_path text check (banner_path like 'banners/%'),
  check (mode <> 'photo' or banner_path is not null)
);
insert into public.portal_design default values;
alter table public.portal_items enable row level security;
alter table public.portal_files enable row level security;
alter table public.portal_design enable row level security;
revoke all on public.portal_items, public.portal_files, public.portal_design from public, anon, authenticated;
grant select, insert, update on public.portal_items to authenticated;
grant select, insert on public.portal_files to authenticated;
grant select, update on public.portal_design to authenticated;
create policy portal_item_read on public.portal_items for select to authenticated using ((select public.portal_is_officer()));
create policy portal_item_add on public.portal_items for insert to authenticated with check ((select public.portal_is_officer()));
create policy portal_item_edit on public.portal_items for update to authenticated using ((select public.portal_is_officer())) with check ((select public.portal_is_officer()));
create policy portal_file_read on public.portal_files for select to authenticated using ((select public.portal_is_officer()));
create policy portal_file_add on public.portal_files for insert to authenticated with check ((select public.portal_is_officer()));
create policy portal_theme_read on public.portal_design for select to authenticated using ((select public.portal_is_officer()));
create policy portal_theme_edit on public.portal_design for update to authenticated using ((select public.portal_is_admin())) with check ((select public.portal_is_admin()));
create trigger portal_item_version before update on public.portal_items for each row execute function public.bump_care_version();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('youth-private','youth-private',false,20971520,array['image/jpeg','image/png','image/webp','image/gif','application/pdf','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
create policy youth_storage_read on storage.objects for select to authenticated
using (bucket_id = 'youth-private' and (select public.portal_is_officer()));
create policy youth_storage_upload on storage.objects for insert to authenticated
with check (bucket_id = 'youth-private' and
  (((storage.foldername(name))[1] = 'files' and (select public.portal_is_officer())) or
   ((storage.foldername(name))[1] = 'banners' and (select public.portal_is_admin()))));
create policy youth_storage_cleanup on storage.objects for delete to authenticated
using (bucket_id = 'youth-private' and owner_id = (select auth.uid())::text and (select public.portal_is_officer())
  and not exists (select 1 from public.portal_files where path = storage.objects.name)
  and not exists (select 1 from public.portal_design where banner_path = storage.objects.name));
alter publication supabase_realtime add table public.portal_items, public.portal_files, public.portal_design;
