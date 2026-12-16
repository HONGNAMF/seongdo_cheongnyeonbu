with recursive restored_items as (
  select id, archived_at from public.portal_items where source_id='notion:43769c7a9c0e81aaa653fe06e6d81b83' and archived_at is not null
  union
  select child.id, child.archived_at from public.portal_items child join restored_items parent
    on child.parent_id=parent.id and child.archived_at=parent.archived_at
)
update public.portal_items set archived_at=null where id in (select id from restored_items);