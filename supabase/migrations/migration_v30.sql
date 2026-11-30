-- Run after migration_v24.sql and migration_v29.sql.
begin;

alter table public.site_feedback alter column user_id drop not null;
alter table public.site_feedback add column if not exists status text not null default 'open'
  check (status in ('open','planned','fixed','closed'));
alter table public.site_feedback add column if not exists updated_at timestamptz;
update public.site_feedback set updated_at=created_at where updated_at is null;
alter table public.site_feedback alter column updated_at set default now();
alter table public.site_feedback alter column updated_at set not null;
create index if not exists site_feedback_user_activity_idx
  on public.site_feedback(user_id,updated_at desc,id);

drop policy if exists "site feedback inbox" on public.site_feedback;
create policy "site feedback inbox" on public.site_feedback for select to authenticated
  using (user_id=(select auth.uid()) or (select public.is_feedback_admin()));

create table if not exists public.feedback_messages (
  id uuid primary key,
  ticket_id uuid not null references public.site_feedback(id) on delete cascade,
  actor text not null check(actor in ('user','admin')),
  body text not null check(length(btrim(body)) between 1 and 3000),
  status text check(status in ('open','planned','fixed','closed')),
  created_at timestamptz not null default now()
);
create index if not exists feedback_messages_thread_idx
  on public.feedback_messages(ticket_id,created_at,id);
alter table public.feedback_messages enable row level security;
revoke all on public.feedback_messages from public,anon,authenticated;
grant select on public.feedback_messages to authenticated;
drop policy if exists "feedback messages thread" on public.feedback_messages;
create policy "feedback messages thread" on public.feedback_messages for select to authenticated
  using (exists(select 1 from public.site_feedback f where f.id=ticket_id));

drop policy if exists "feedback screenshot owner read" on storage.objects;
create policy "feedback screenshot owner read" on storage.objects for select to authenticated using (
  bucket_id='feedback-screenshots' and exists(
    select 1 from public.site_feedback f where f.screenshot_path=name and f.user_id=(select auth.uid())
  )
);

create table if not exists public.feedback_telegram_accounts (
  chat_id bigint primary key check(chat_id>0),
  user_id uuid unique references auth.users(id) on delete cascade
);
create table if not exists public.feedback_telegram_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code uuid not null unique,
  expires_at timestamptz not null
);
create table if not exists public.feedback_telegram_threads (
  ticket_id uuid primary key references public.site_feedback(id) on delete cascade,
  chat_id bigint not null references public.feedback_telegram_accounts(chat_id) on delete cascade
);
create table if not exists public.feedback_telegram_outbox (
  id bigint generated always as identity primary key,
  ticket_id uuid not null references public.site_feedback(id) on delete cascade,
  receiver text not null check(receiver in ('admin','user')),
  message text not null,
  chat_id bigint,
  attempts integer not null default 0,
  next_attempt timestamptz not null default now(),
  delivered_at timestamptz
);
alter table public.feedback_telegram_accounts enable row level security;
alter table public.feedback_telegram_codes enable row level security;
alter table public.feedback_telegram_threads enable row level security;
alter table public.feedback_telegram_outbox enable row level security;
revoke all on public.feedback_telegram_accounts,public.feedback_telegram_codes,
  public.feedback_telegram_threads,public.feedback_telegram_outbox from public,anon,authenticated;
grant select on public.feedback_telegram_outbox to service_role;

create or replace function public.feedback_enqueue(p_ticket uuid,p_receiver text,p_message text)
returns void language plpgsql security definer set search_path='' as $$
declare destination bigint;
begin
  if p_receiver='user' then
    select coalesce(a.chat_id,t.chat_id) into destination
      from public.site_feedback f left join public.feedback_telegram_accounts a on a.user_id=f.user_id
      left join public.feedback_telegram_threads t on t.ticket_id=f.id where f.id=p_ticket;
    if destination is null then return; end if;
  end if;
  insert into public.feedback_telegram_outbox(ticket_id,receiver,message,chat_id)
    values(p_ticket,p_receiver,p_message,destination);
end;
$$;
revoke all on function public.feedback_enqueue(uuid,text,text) from public,anon,authenticated;

create or replace function public.site_feedback_set_sender()
returns trigger language plpgsql security definer set search_path='' as $$
declare profile_name text;
begin
  select left(nullif(btrim(p.display_name),''),100) into profile_name
    from public.profiles p where p.user_id=new.user_id;
  new.sender_nickname := coalesce(profile_name,new.sender_nickname);
  return new;
end;
$$;

create or replace function public.feedback_ticket_notice()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform public.feedback_enqueue(new.id,'admin',
    case new.kind when 'bug' then 'Ошибка' else 'Идея' end||' · '||
    coalesce(new.sender_nickname,'Без ника')||chr(10)||new.message);
  return new;
end;
$$;
revoke all on function public.feedback_ticket_notice() from public,anon,authenticated;
drop trigger if exists feedback_ticket_notice on public.site_feedback;
create trigger feedback_ticket_notice after insert on public.site_feedback
  for each row execute function public.feedback_ticket_notice();

create or replace function public.feedback_append(p_ticket uuid,p_id uuid,p_actor text,p_message text,p_status text)
returns void language plpgsql security definer set search_path='' as $$
declare content text := nullif(btrim(p_message),''); row_status text;
begin
  if p_id is null or p_actor not in ('admin','user') or
    (p_status is not null and (p_actor<>'admin' or p_status not in ('open','planned','fixed','closed'))) or
    (content is null and p_status is null) or length(content)>3000 then
    raise exception 'Invalid reply' using errcode='22023';
  end if;
  select status into row_status from public.site_feedback where id=p_ticket for update;
  if not found then raise exception 'Ticket not found' using errcode='42501'; end if;
  if exists(select 1 from public.feedback_messages where id=p_id and ticket_id=p_ticket and actor=p_actor) then return; end if;
  if p_actor='user' and row_status='closed' then raise exception 'Ticket closed' using errcode='22023'; end if;
  if p_status is not null and p_status=row_status and content is null then return; end if;
  if content is null then
    content := case p_status when 'planned' then 'Займусь этим'
      when 'fixed' then 'Исправлено' when 'closed' then 'Заявка закрыта' else 'Заявка открыта снова' end;
  end if;
  insert into public.feedback_messages(id,ticket_id,actor,body,status) values(p_id,p_ticket,p_actor,content,p_status);
  update public.site_feedback set updated_at=now(),status=coalesce(p_status,row_status) where id=p_ticket;
  perform public.feedback_enqueue(p_ticket,case p_actor when 'admin' then 'user' else 'admin' end,content);
end;
$$;
revoke all on function public.feedback_append(uuid,uuid,text,text,text) from public,anon,authenticated;

create or replace function public.feedback_reply(p_ticket uuid,p_id uuid,p_message text,p_status text default null)
returns void language plpgsql security definer set search_path='' as $$
declare caller uuid := auth.uid(); admin boolean := public.is_feedback_admin();
begin
  if caller is null or not exists(
    select 1 from public.site_feedback where id=p_ticket and (admin or user_id=caller)
  ) then raise exception 'Ticket unavailable' using errcode='42501'; end if;
  perform public.feedback_append(p_ticket,p_id,case when admin then 'admin' else 'user' end,p_message,p_status);
end;
$$;
revoke all on function public.feedback_reply(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.feedback_reply(uuid,uuid,text,text) to authenticated;

create or replace function public.feedback_telegram_link()
returns text language plpgsql security definer set search_path='' as $$
declare caller uuid := auth.uid(); token uuid := gen_random_uuid();
begin
  if caller is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if exists(select 1 from public.feedback_telegram_accounts where user_id=caller) then return null; end if;
  insert into public.feedback_telegram_codes(user_id,code,expires_at) values(caller,token,now()+interval '10 minutes')
    on conflict(user_id) do update set code=excluded.code,expires_at=excluded.expires_at;
  return token::text;
end;
$$;
revoke all on function public.feedback_telegram_link() from public,anon,authenticated;
grant execute on function public.feedback_telegram_link() to authenticated;

create or replace function public.feedback_telegram_unlink()
returns void language plpgsql security definer set search_path='' as $$
begin
  update public.feedback_telegram_accounts set user_id=null where user_id=auth.uid();
  delete from public.feedback_telegram_codes where user_id=auth.uid();
  delete from public.feedback_telegram_threads t using public.site_feedback f
    where t.ticket_id=f.id and f.user_id=auth.uid();
  update public.feedback_telegram_outbox o set delivered_at=now() from public.site_feedback f
    where o.ticket_id=f.id and f.user_id=auth.uid() and o.receiver='user' and o.delivered_at is null;
end;
$$;
revoke all on function public.feedback_telegram_unlink() from public,anon,authenticated;
grant execute on function public.feedback_telegram_unlink() to authenticated;

create or replace function public.feedback_bot_link(p_chat bigint,p_code uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare owner_id uuid;
begin
  select user_id into owner_id from public.feedback_telegram_codes
    where code=p_code and expires_at>now() for update;
  if owner_id is null then return false; end if;
  insert into public.feedback_telegram_accounts(chat_id,user_id) values(p_chat,owner_id)
    on conflict(chat_id) do update set user_id=excluded.user_id
      where feedback_telegram_accounts.user_id is null or feedback_telegram_accounts.user_id=excluded.user_id;
  if not found then return false; end if;
  update public.site_feedback f set user_id=owner_id from public.feedback_telegram_threads t
    where f.id=t.ticket_id and t.chat_id=p_chat and f.user_id is null;
  delete from public.feedback_telegram_codes where user_id=owner_id;
  return true;
exception when unique_violation then return false;
end;
$$;

create or replace function public.feedback_bot_create(p_chat bigint,p_id uuid,p_kind text,p_message text,p_nickname text)
returns void language plpgsql security definer set search_path='' as $$
declare caller uuid;
begin
  insert into public.feedback_telegram_accounts(chat_id) values(p_chat) on conflict do nothing;
  select user_id into caller from public.feedback_telegram_accounts where chat_id=p_chat for update;
  insert into public.site_feedback(id,user_id,kind,message,sender_nickname)
    values(p_id,caller,p_kind,btrim(p_message),left(p_nickname,100)) on conflict(id) do nothing;
  insert into public.feedback_telegram_threads(ticket_id,chat_id) values(p_id,p_chat) on conflict(ticket_id) do nothing;
end;
$$;

create or replace function public.feedback_bot_reply(p_chat bigint,p_admin boolean,p_ticket uuid,p_id uuid,p_message text,p_status text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not p_admin and not exists(
    select 1 from public.site_feedback f
      left join public.feedback_telegram_accounts a on a.user_id=f.user_id
      left join public.feedback_telegram_threads t on t.ticket_id=f.id
      where f.id=p_ticket and (a.chat_id=p_chat or (f.user_id is null and t.chat_id=p_chat))
  ) then raise exception 'Ticket unavailable' using errcode='42501'; end if;
  perform public.feedback_append(p_ticket,p_id,case when p_admin then 'admin' else 'user' end,p_message,p_status);
end;
$$;

create or replace function public.feedback_bot_list(p_chat bigint,p_admin boolean)
returns table(id uuid,kind text,status text,message text,updated_at timestamptz)
language sql stable security definer set search_path='' as $$
  select f.id,f.kind,f.status,left(f.message,180),f.updated_at
    from public.site_feedback f
    left join public.feedback_telegram_accounts a on a.user_id=f.user_id
    left join public.feedback_telegram_threads t on t.ticket_id=f.id
    where p_admin or a.chat_id=p_chat or (f.user_id is null and t.chat_id=p_chat)
    order by f.updated_at desc,f.id limit 8;
$$;

create or replace function public.feedback_bot_ack(p_id bigint,p_ok boolean,p_permanent boolean)
returns void language sql security definer set search_path='' as $$
  update public.feedback_telegram_outbox
    set delivered_at=case when p_ok or p_permanent then now() else null end,
        attempts=attempts+1,
        next_attempt=now()+make_interval(secs=>least(3600, (15*power(2,least(attempts,8)))::int))
    where id=p_id and delivered_at is null;
$$;

revoke all on function public.feedback_bot_link(bigint,uuid),public.feedback_bot_create(bigint,uuid,text,text,text),
  public.feedback_bot_reply(bigint,boolean,uuid,uuid,text,text),public.feedback_bot_list(bigint,boolean),
  public.feedback_bot_ack(bigint,boolean,boolean) from public,anon,authenticated;
grant execute on function public.feedback_bot_link(bigint,uuid),public.feedback_bot_create(bigint,uuid,text,text,text),
  public.feedback_bot_reply(bigint,boolean,uuid,uuid,text,text),public.feedback_bot_list(bigint,boolean),
  public.feedback_bot_ack(bigint,boolean,boolean) to service_role;
commit;
