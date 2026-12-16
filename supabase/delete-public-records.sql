create policy delete_public_portal_records on public.portal_items for delete to anon, authenticated
using (archived_at is null and kind in ('메모','주요 행사','회의록','일반 업무','게시글'));