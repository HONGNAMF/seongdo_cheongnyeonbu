alter table public.portal_items add column event_color text
  check (event_color is null or event_color ~ '^#[0-9a-fA-F]{6}$');