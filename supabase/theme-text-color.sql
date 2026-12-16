alter table public.portal_design add column text_color text
  check (text_color is null or text_color ~ '^#[0-9a-fA-F]{6}$');