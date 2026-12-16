alter table public.portal_design add column weather text not null default 'none'
  check (weather in ('none','sunny','cloudy','rain','snow'));
