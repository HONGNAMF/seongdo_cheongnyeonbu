alter table public.password_posts add column edit_hash text not null check (edit_hash ~ '^[0-9a-f]{64}$');
alter table public.password_posts add column version integer not null default 1;
revoke select on public.password_posts from anon, authenticated;
grant select (id,label,salt,content,created_at,version), insert (edit_hash) on public.password_posts to anon, authenticated;

create schema if not exists portal_internal;
revoke all on schema portal_internal from public;
grant usage on schema portal_internal to anon, authenticated;
create function portal_internal.update_password_post(item_id uuid, last_version integer, proof text, new_content bytea)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if proof is null or proof !~ '^[0-9a-f]{64}$' or new_content is null or octet_length(new_content) > 12000000 then
    return false;
  end if;
  update public.password_posts
     set content = new_content, version = version + 1
   where id = item_id and version = last_version
     and edit_hash = encode(sha256(decode(proof, 'hex')), 'hex');
  return found;
end;
$$;
revoke all on function portal_internal.update_password_post(uuid,integer,text,bytea) from public;
grant execute on function portal_internal.update_password_post(uuid,integer,text,bytea) to anon, authenticated;

create function public.update_password_post(item_id uuid, last_version integer, proof text, new_content bytea)
returns boolean language sql security invoker set search_path = '' as $$
  select portal_internal.update_password_post(item_id,last_version,proof,new_content)
$$;
revoke all on function public.update_password_post(uuid,integer,text,bytea) from public;
grant execute on function public.update_password_post(uuid,integer,text,bytea) to anon, authenticated;
