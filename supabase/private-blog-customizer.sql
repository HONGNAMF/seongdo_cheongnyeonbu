create table portal_internal.blog_theme_backup_before_customizer as
select now() as captured_at, to_jsonb(portal_design) as shared_theme from public.portal_design;
revoke all on portal_internal.blog_theme_backup_before_customizer from public, anon, authenticated;

create table public.portal_blog_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null check (jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 450000),
  version integer not null default 1
);
alter table public.portal_blog_preferences enable row level security;
revoke all on public.portal_blog_preferences from public, anon, authenticated;
grant select, insert, update on public.portal_blog_preferences to authenticated;
create policy own_blog_preferences on public.portal_blog_preferences for all to authenticated
using (user_id = (select auth.uid()) and (select public.portal_is_officer()))
with check (user_id = (select auth.uid()) and (select public.portal_is_officer()));
create trigger portal_blog_preferences_version before update on public.portal_blog_preferences
for each row execute function public.bump_care_version();

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('youth-blog-private','youth-blog-private',false,5242880,
array['image/png','image/webp','image/jpeg','image/gif']);
create policy blog_assets_read on storage.objects for select to authenticated
using (bucket_id = 'youth-blog-private' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.portal_is_officer()));
create policy blog_assets_write on storage.objects for insert to authenticated
with check (bucket_id = 'youth-blog-private' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.portal_is_officer()));
create policy blog_assets_delete on storage.objects for delete to authenticated
using (bucket_id = 'youth-blog-private' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.portal_is_officer())
  and not exists (
    select 1 from public.portal_blog_preferences p,
    lateral jsonb_array_elements(case when jsonb_typeof(p.settings -> 'assets') = 'array' then p.settings -> 'assets' else '[]'::jsonb end) a
    where p.user_id=(select auth.uid()) and a ->> 'path' = storage.objects.name
  ));