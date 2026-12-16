alter table public.portal_items add column archived_at timestamptz;
with recursive archived_items as (
  select id from public.portal_items where source_id='notion:43769c7a9c0e81aaa653fe06e6d81b83'
  union
  select child.id from public.portal_items child join archived_items parent on child.parent_id=parent.id
)
update public.portal_items set archived_at=now()
where id in (select id from archived_items) and archived_at is null;