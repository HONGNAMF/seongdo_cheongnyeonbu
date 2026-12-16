alter table public.portal_items drop constraint portal_items_kind_check;
alter table public.portal_items add constraint portal_items_kind_check
  check (kind in ('주요 행사','회의록','일반 업무','메모','게시글'));
alter table public.portal_items add constraint portal_post_year_check
  check (kind <> '게시글' or (details ->> 'board_year' is not null and details ->> 'board_year' ~ '^[1-9][0-9]{3}$'));
alter table public.portal_items add column created_at timestamptz not null default now();
alter table public.portal_design add column board_title text not null default '청년부 이야기'
  check (length(trim(board_title)) between 1 and 80);
alter table public.portal_design add column board_layout text not null default 'blog'
  check (board_layout in ('blog','cards'));
