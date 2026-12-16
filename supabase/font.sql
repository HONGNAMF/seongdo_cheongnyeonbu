alter table public.portal_design add column font text not null default 'system'
  check (font in ('system','gothic','serif','mono'));