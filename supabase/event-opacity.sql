alter table public.portal_items add column event_opacity integer not null default 100
  check (event_opacity between 10 and 100);