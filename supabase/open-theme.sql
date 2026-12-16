grant select on public.portal_design to anon;
create policy public_portal_design_read on public.portal_design for select to anon, authenticated using (true);
