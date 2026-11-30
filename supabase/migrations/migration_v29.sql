-- Выполнить после migration_v24.sql в Supabase SQL Editor.
begin;

alter table public.site_feedback
  add column if not exists sender_nickname text,
  add column if not exists diagnostics jsonb;

alter table public.site_feedback drop constraint if exists site_feedback_diagnostics_check;
alter table public.site_feedback add constraint site_feedback_diagnostics_check check (
  diagnostics is null or (
    kind = 'bug' and jsonb_typeof(diagnostics) = 'object' and octet_length(diagnostics::text) <= 8192
  )
);

grant insert (diagnostics) on public.site_feedback to authenticated;

-- Snapshot the profile nickname at submission. Clients cannot set it.
create or replace function public.site_feedback_set_sender()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  select left(nullif(btrim(p.display_name), ''), 100) into new.sender_nickname
  from public.profiles as p where p.user_id = new.user_id;
  return new;
end;
$$;
revoke all on function public.site_feedback_set_sender() from public, anon, authenticated;

drop trigger if exists site_feedback_set_sender on public.site_feedback;
create trigger site_feedback_set_sender before insert on public.site_feedback
  for each row execute function public.site_feedback_set_sender();

commit;
