grant delete on public.portal_files to anon, authenticated;
create policy open_files_delete on public.portal_files for delete to anon, authenticated
using (is_public);
create policy officer_files_delete on public.portal_files for delete to authenticated
using ((select public.portal_is_officer()));

create policy open_attachment_objects_delete on storage.objects for delete to anon, authenticated
using (bucket_id='youth-private' and (storage.foldername(name))[1]='open'
  and exists (select 1 from public.portal_files where path=storage.objects.name and is_public));
create policy officer_attachment_objects_delete on storage.objects for delete to authenticated
using (bucket_id='youth-private' and (storage.foldername(name))[1]='files' and (select public.portal_is_officer())
  and exists (select 1 from public.portal_files where path=storage.objects.name));