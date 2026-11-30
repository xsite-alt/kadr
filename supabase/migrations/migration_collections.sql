-- For a fresh project, after migration_friends.sql. An existing working collections installation can keep its policies.
begin;
create table if not exists public.collections (
 id bigint generated always as identity primary key,
 owner uuid not null default auth.uid() references auth.users on delete cascade,
 name text not null check(length(btrim(name)) between 1 and 80),
 created_at timestamptz not null default now()
);
create table if not exists public.collection_members (
 collection_id bigint references public.collections on delete cascade,
 user_id uuid references auth.users on delete cascade,
 primary key(collection_id,user_id)
);
create table if not exists public.collection_items (
 id bigint generated always as identity primary key,
 collection_id bigint not null references public.collections on delete cascade,
 added_by uuid default auth.uid() references auth.users on delete set null,
 tmdb_id integer not null,
 media_type text not null check(media_type in ('movie','tv')),
 title text not null,
 year text,
 poster text,
 created_at timestamptz not null default now(),
 unique(collection_id,tmdb_id,media_type)
);

create or replace function public.collection_owner_v37(p_collection bigint) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.collections where id=p_collection and owner=auth.uid());
$$;
create or replace function public.collection_access_v37(p_collection bigint) returns boolean
language sql stable security definer set search_path='' as $$
 select public.collection_owner_v37(p_collection) or exists(
   select 1 from public.collection_members where collection_id=p_collection and user_id=auth.uid()
 );
$$;
revoke all on function public.collection_owner_v37(bigint),public.collection_access_v37(bigint) from public,anon,authenticated;
grant execute on function public.collection_owner_v37(bigint),public.collection_access_v37(bigint) to authenticated;

alter table public.collections enable row level security;
alter table public.collection_members enable row level security;
alter table public.collection_items enable row level security;
revoke all on public.collections,public.collection_members,public.collection_items from anon;
grant select,insert,delete on public.collections,public.collection_members,public.collection_items to authenticated;
grant update(name) on public.collections to authenticated;

drop policy if exists collections_read_v37 on public.collections;
create policy collections_read_v37 on public.collections for select to authenticated using(owner=auth.uid() or public.collection_access_v37(id));
drop policy if exists collections_create_v37 on public.collections;
create policy collections_create_v37 on public.collections for insert to authenticated with check(owner=auth.uid());
drop policy if exists collections_rename_v37 on public.collections;
create policy collections_rename_v37 on public.collections for update to authenticated using(owner=auth.uid()) with check(owner=auth.uid());
drop policy if exists collections_delete_v37 on public.collections;
create policy collections_delete_v37 on public.collections for delete to authenticated using(owner=auth.uid());

drop policy if exists collection_members_read_v37 on public.collection_members;
create policy collection_members_read_v37 on public.collection_members for select to authenticated using(public.collection_access_v37(collection_id));
drop policy if exists collection_members_invite_v37 on public.collection_members;
create policy collection_members_invite_v37 on public.collection_members for insert to authenticated
 with check(public.collection_owner_v37(collection_id) and user_id<>auth.uid() and public.is_friend(user_id));
drop policy if exists collection_members_leave_v37 on public.collection_members;
create policy collection_members_leave_v37 on public.collection_members for delete to authenticated
 using(user_id=auth.uid() or public.collection_owner_v37(collection_id));

drop policy if exists collection_items_read_v37 on public.collection_items;
create policy collection_items_read_v37 on public.collection_items for select to authenticated using(public.collection_access_v37(collection_id));
drop policy if exists collection_items_add_v37 on public.collection_items;
create policy collection_items_add_v37 on public.collection_items for insert to authenticated
 with check(added_by=auth.uid() and public.collection_access_v37(collection_id));
drop policy if exists collection_items_remove_v37 on public.collection_items;
create policy collection_items_remove_v37 on public.collection_items for delete to authenticated
 using(public.collection_access_v37(collection_id) and (added_by=auth.uid() or public.collection_owner_v37(collection_id)));
commit;
