alter table public.portal_design add column season text not null default 'auto'
  check (season in ('auto','none','christmas','chuseok'));
