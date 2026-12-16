alter table public.portal_contact_tables add column section_key text not null default ''
  check (length(section_key) <= 240);
alter table public.portal_contact_tables drop constraint portal_contact_tables_pkey;
alter table public.portal_contact_tables add primary key (item_id, section_key);