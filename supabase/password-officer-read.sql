create table public.password_post_officer_copies (
  post_id uuid primary key references public.password_posts(id) on delete cascade,
  version integer not null,
  payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text) <= 6500000)
);
alter table public.password_post_officer_copies enable row level security;
revoke all on public.password_post_officer_copies from public, anon, authenticated;
grant select on public.password_post_officer_copies to authenticated;
create policy password_post_officer_read on public.password_post_officer_copies
for select to authenticated using ((select public.portal_is_officer()));

create function portal_internal.save_password_post(
  post_label text, post_salt text, post_content bytea, post_hash text, officer_payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  insert into public.password_posts(label,salt,content,edit_hash)
  values(post_label,post_salt,post_content,post_hash) returning id into new_id;
  insert into public.password_post_officer_copies(post_id,version,payload) values(new_id,1,officer_payload);
  return new_id;
end $$;
create function portal_internal.edit_password_post(
  item_id uuid, last_version integer, proof text, new_content bytea, officer_payload jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not portal_internal.update_password_post(item_id,last_version,proof,new_content) then return false; end if;
  insert into public.password_post_officer_copies(post_id,version,payload)
    values(item_id,last_version+1,officer_payload)
    on conflict(post_id) do update set version=excluded.version,payload=excluded.payload;
  return true;
end $$;
revoke all on function portal_internal.save_password_post(text,text,bytea,text,jsonb), portal_internal.edit_password_post(uuid,integer,text,bytea,jsonb) from public;
grant execute on function portal_internal.save_password_post(text,text,bytea,text,jsonb), portal_internal.edit_password_post(uuid,integer,text,bytea,jsonb) to anon,authenticated;
create function public.save_password_post(post_label text,post_salt text,post_content bytea,post_hash text,officer_payload jsonb)
returns uuid language sql security invoker set search_path = '' as $$
  select portal_internal.save_password_post(post_label,post_salt,post_content,post_hash,officer_payload)
$$;
create function public.edit_password_post(item_id uuid,last_version integer,proof text,new_content bytea,officer_payload jsonb)
returns boolean language sql security invoker set search_path = '' as $$
  select portal_internal.edit_password_post(item_id,last_version,proof,new_content,officer_payload)
$$;
revoke all on function public.save_password_post(text,text,bytea,text,jsonb), public.edit_password_post(uuid,integer,text,bytea,jsonb) from public;
grant execute on function public.save_password_post(text,text,bytea,text,jsonb), public.edit_password_post(uuid,integer,text,bytea,jsonb) to anon,authenticated;
