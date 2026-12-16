insert into public.portal_items (id,source_id,kind,title,event_date,notes)
select id,'shared:' || id,'일반 업무',title,event_date,notes from public.shared_schedules
on conflict (source_id) do nothing;
revoke all on public.shared_schedules from public, anon, authenticated;
revoke insert (title,event_date,notes), update (title,event_date,notes) on public.shared_schedules from anon, authenticated;
alter publication supabase_realtime drop table public.shared_schedules;
