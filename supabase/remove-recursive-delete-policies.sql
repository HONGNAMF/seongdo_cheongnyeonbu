drop policy if exists delete_mission_subtask on public.portal_items;
drop policy if exists delete_events on public.portal_items;
notify pgrst, 'reload schema';