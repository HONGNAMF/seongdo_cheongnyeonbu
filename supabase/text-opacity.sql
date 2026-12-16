alter table public.portal_design add column text_opacity integer not null default 100
  check (text_opacity between 20 and 100);