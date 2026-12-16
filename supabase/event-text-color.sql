alter table public.portal_items add column event_text_color text
  check (event_text_color is null or event_text_color ~ '^#[0-9a-fA-F]{6}$');