alter table public.portal_design add column banner_note text not null default '☆비번 : 4층 비밀번호로 통일'
  check (length(banner_note) <= 120);