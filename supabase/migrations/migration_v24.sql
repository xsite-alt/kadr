-- Запускать одним запросом в Supabase SQL Editor после migration_friends.sql.
begin;

create or replace function public.profile_friend_count(friend_id uuid)
returns bigint
language sql stable security definer set search_path = ''
as $$
  select case when (select auth.uid()) = friend_id or public.is_friend(friend_id)
    then (select count(*) from public.friendships where user_a = friend_id or user_b = friend_id)
    else null end;
$$;
revoke all on function public.profile_friend_count(uuid) from public, anon;
grant execute on function public.profile_friend_count(uuid) to authenticated;

create or replace function public.is_feedback_admin()
returns boolean
language sql stable set search_path = ''
as $$
  select coalesce(lower((select auth.jwt()) ->> 'email') in ('bogdanpexno@gmail.com'), false);
$$;
revoke all on function public.is_feedback_admin() from public, anon;
grant execute on function public.is_feedback_admin() to authenticated;

create table if not exists public.site_feedback (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('idea', 'bug')),
  message text not null check (length(btrim(message)) between 1 and 3000),
  screenshot_path text check (
    screenshot_path is null or screenshot_path in (
      user_id::text || '/' || id::text || '.png',
      user_id::text || '/' || id::text || '.jpg',
      user_id::text || '/' || id::text || '.webp'
    )
  ),
  created_at timestamptz not null default now()
);
create index if not exists site_feedback_created_idx on public.site_feedback (created_at desc);
alter table public.site_feedback enable row level security;
revoke all on table public.site_feedback from anon, authenticated;
grant insert (id, user_id, kind, message, screenshot_path), select on table public.site_feedback to authenticated;
drop policy if exists "site feedback submit" on public.site_feedback;
create policy "site feedback submit" on public.site_feedback for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "site feedback inbox" on public.site_feedback;
create policy "site feedback inbox" on public.site_feedback for select to authenticated
  using ((select public.is_feedback_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feedback-screenshots', 'feedback-screenshots', false, 5242880, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "feedback screenshot insert" on storage.objects;
create policy "feedback screenshot insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'feedback-screenshots'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$');
drop policy if exists "feedback screenshot admin read" on storage.objects;
create policy "feedback screenshot admin read" on storage.objects for select to authenticated
  using (bucket_id = 'feedback-screenshots' and (select public.is_feedback_admin()));
-- A failed submission may remove only the sender's unlinked upload.
create or replace function public.feedback_upload_pending(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select (select auth.uid())::text = split_part(object_name, '/', 1)
    and not exists (select 1 from public.site_feedback where screenshot_path = object_name);
$$;
revoke all on function public.feedback_upload_pending(text) from public, anon;
grant execute on function public.feedback_upload_pending(text) to authenticated;

drop policy if exists "feedback pending screenshot read" on storage.objects;
create policy "feedback pending screenshot read" on storage.objects for select to authenticated
  using (bucket_id = 'feedback-screenshots' and public.feedback_upload_pending(name));
drop policy if exists "feedback pending screenshot delete" on storage.objects;
create policy "feedback pending screenshot delete" on storage.objects for delete to authenticated
  using (bucket_id = 'feedback-screenshots' and public.feedback_upload_pending(name));
commit;
