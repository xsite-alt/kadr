-- Run after migration_v30.sql. No existing tickets are deleted by this migration.
begin;

drop policy if exists "feedback screenshot admin delete" on storage.objects;
create policy "feedback screenshot admin delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'feedback-screenshots' and (select public.is_feedback_admin())
    and exists (select 1 from public.site_feedback f where f.screenshot_path = storage.objects.name)
  );

create or replace function public.feedback_delete(p_ticket uuid)
returns void language plpgsql security definer set search_path='' as $$
declare
  attachment text;
begin
  if not coalesce(public.is_feedback_admin(), false) then
    raise exception 'Feedback administrator required' using errcode='42501';
  end if;

  select screenshot_path into attachment from public.site_feedback
    where id=p_ticket for update;
  if not found then return; end if;

  if attachment is not null and exists (
    select 1 from storage.objects where bucket_id='feedback-screenshots' and name=attachment
  ) then
    raise exception 'Remove the attachment through the Storage API first' using errcode='55000';
  end if;

  -- Existing foreign keys cascade to replies, Telegram threads and the outbox.
  delete from public.site_feedback where id=p_ticket;
end;
$$;
revoke all on function public.feedback_delete(uuid) from public,anon,authenticated;
grant execute on function public.feedback_delete(uuid) to authenticated;

commit;
