grant select, insert, update on public.portal_items to anon;
create policy open_items_read on public.portal_items for select to anon, authenticated using (true);
create policy open_items_add on public.portal_items for insert to anon, authenticated with check (true);
create policy open_items_edit on public.portal_items for update to anon, authenticated using (true) with check (true);

alter table public.portal_files add column is_public boolean not null default false;
alter table public.portal_files drop constraint portal_files_path_check;
alter table public.portal_files add constraint portal_files_path_check
  check ((path is null) or (is_public and path like 'open/%') or (not is_public and path like 'files/%'));
grant select, insert on public.portal_files to anon;
create policy open_files_read on public.portal_files for select to anon, authenticated using (is_public);
create policy open_files_add on public.portal_files for insert to anon, authenticated with check (is_public);
create policy open_objects_read on storage.objects for select to anon, authenticated
  using (bucket_id='youth-private' and (storage.foldername(name))[1]='open'
    and exists(select 1 from public.portal_files where path=storage.objects.name and is_public));
create policy open_objects_create on storage.objects for insert to anon, authenticated
  with check (bucket_id='youth-private' and (storage.foldername(name))[1]='open');

create table public.password_posts (
  id uuid primary key default gen_random_uuid(),
  label text not null check (length(trim(label)) between 1 and 100),
  salt text not null check (length(salt) = 32),
  content bytea not null check (length(content) <= 12000000),
  created_at timestamptz not null default now()
);
alter table public.password_posts enable row level security;
revoke all on public.password_posts from public, anon, authenticated;
grant select, insert (label, salt, content) on public.password_posts to anon, authenticated;
create policy password_posts_read on public.password_posts for select to anon, authenticated using (true);
create policy password_posts_add on public.password_posts for insert to anon, authenticated with check (true);
alter publication supabase_realtime add table public.password_posts;
