alter table public.portal_contact_tables add column columns text[] not null default '{}'
  check (cardinality(columns) between 0 and 12 and octet_length(columns::text) <= 5000);