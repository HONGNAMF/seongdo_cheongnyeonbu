alter table public.portal_items add column event_priority text not null default '보통'
  check (event_priority in ('보통','중요','긴급'));