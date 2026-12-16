grant delete on public.portal_items to anon, authenticated;
create policy delete_mission_subtask on public.portal_items for delete to anon, authenticated
using (kind = '일반 업무' and exists (
  select 1 from public.portal_items as parent where parent.id = portal_items.parent_id
    and parent.source_id = 'notion:43769c7a9c0e81aaa653fe06e6d81b83'
));