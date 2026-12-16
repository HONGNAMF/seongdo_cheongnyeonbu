alter table public.portal_design drop constraint portal_design_font_check;
alter table public.portal_design add constraint portal_design_font_check
  check (font in ('system', 'gothic', 'serif', 'mono', 'noto-sans', 'noto-serif', 'gowun-dodum', 'gowun-batang', 'nanum-gothic', 'nanum-myeongjo', 'jua', 'dohyeon', 'black-han', 'gaegu', 'poor-story'));