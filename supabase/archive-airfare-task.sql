update public.portal_items as task
set archived_at = now()
from public.portal_items as event
where task.parent_id=event.id and event.source_id='notion:43769c7a9c0e81aaa653fe06e6d81b83'
  and task.source_id='notion:43769c7a9c0e811caeb3e3cdb5b8637f'
  and task.archived_at is null;