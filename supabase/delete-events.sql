create policy delete_events on public.portal_items for delete to anon, authenticated
using (kind = '주요 행사');