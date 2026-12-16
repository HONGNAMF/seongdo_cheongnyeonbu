create function public.delete_portal_item(item_id uuid, expected_version integer)
returns text language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.portal_items
  where id = item_id and version = expected_version and archived_at is null;
  if found then return 'deleted'; end if;
  return 'changed';
exception when foreign_key_violation then
  return 'linked';
end;
$$;
revoke all on function public.delete_portal_item(uuid, integer) from public;
grant execute on function public.delete_portal_item(uuid, integer) to anon, authenticated;