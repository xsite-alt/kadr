-- Run after migration_v36.sql.
begin;

alter table public.profiles add column if not exists presentation jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists activity_visible boolean not null default true;
alter table public.profiles drop constraint if exists profile_presentation_v37;
alter table public.profiles add constraint profile_presentation_v37
  check (jsonb_typeof(presentation)='object' and octet_length(presentation::text)<=2400);

-- Keep existing codes working, but remove the code from friend-readable profile rows.
create table if not exists public.friend_invite_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique
);
alter table public.friend_invite_codes enable row level security;
revoke all on public.friend_invite_codes from public,anon,authenticated;
insert into public.friend_invite_codes(user_id,code)
  select user_id,invite_code from public.profiles where invite_code is not null
  on conflict(user_id) do nothing;
update public.profiles set invite_code=null where invite_code is not null;

create or replace function public.my_invite_code() returns text
language plpgsql security definer set search_path='' as $$
declare caller uuid:=auth.uid(); result text;
begin
  if caller is null then raise exception 'Нужно войти'; end if;
  perform pg_advisory_xact_lock(hashtextextended(caller::text,37));
  select code into result from public.friend_invite_codes where user_id=caller;
  while result is null loop
    insert into public.friend_invite_codes(user_id,code)
      values(caller,upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)))
      on conflict(code) do nothing returning code into result;
  end loop;
  return result;
end $$;

create or replace function public.add_friend(code text) returns text
language plpgsql security definer set search_path='' as $$
declare caller uuid:=auth.uid(); other uuid; result text;
begin
  if caller is null then raise exception 'Нужно войти'; end if;
  select c.user_id,coalesce(p.display_name,'') into other,result
    from public.friend_invite_codes c left join public.profiles p on p.user_id=c.user_id
    where c.code=upper(btrim(add_friend.code));
  if other is null then raise exception 'Код не найден'; end if;
  if other=caller then raise exception 'Это ваш собственный код'; end if;
  insert into public.friendships(user_a,user_b) values(least(caller,other),greatest(caller,other))
    on conflict do nothing;
  return result;
end $$;
revoke all on function public.my_invite_code(), public.add_friend(text) from public,anon;
grant execute on function public.my_invite_code(), public.add_friend(text) to authenticated;

create table if not exists public.profile_activity (
  id bigint generated always as identity primary key,
  actor uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('watched','watchlist','rating','achievement')),
  title text not null,
  tmdb_id integer,
  media_type text,
  value integer,
  happened_at timestamptz not null default now(),
  exact_time boolean not null default true,
  dedupe text,
  unique(actor,dedupe)
);
create index if not exists profile_activity_actor_v37 on public.profile_activity(actor,happened_at desc,id desc);
create index if not exists profile_activity_kind_v37 on public.profile_activity(actor,kind,happened_at desc,id desc);
alter table public.profile_activity enable row level security;
revoke all on public.profile_activity from public,anon,authenticated;

create or replace function public.profile_activity_movie() returns trigger
language plpgsql security definer set search_path='' as $$
declare entry_kind text; event_time timestamptz:=now(); precise boolean:=true; event_value integer;
begin
  if tg_op='INSERT' or new.status is distinct from old.status then
    if new.status='watched' and coalesce(new.date_guess,false) then return new; end if;
    entry_kind:=new.status;
    event_value:=case when new.status='watched' then new.my_rating end;
    if tg_op='INSERT' and new.status='watched' and new.watched_at<(now() at time zone 'UTC')::date-1 then
      event_time:=new.watched_at::timestamp at time zone 'UTC'; precise:=false;
    end if;
  elsif new.status='watched' and new.my_rating is not null and new.my_rating is distinct from old.my_rating then
    entry_kind:='rating'; event_value:=new.my_rating;
  else return new;
  end if;
  insert into public.profile_activity(actor,kind,title,tmdb_id,media_type,value,happened_at,exact_time)
    values(new.user_id,entry_kind,left(new.title,220),new.tmdb_id,new.media_type,event_value,event_time,precise);
  return new;
end $$;
revoke all on function public.profile_activity_movie() from public,anon,authenticated;
drop trigger if exists profile_activity_movie_v37 on public.movies;
create trigger profile_activity_movie_v37 after insert or update of status,my_rating on public.movies
  for each row execute function public.profile_activity_movie();

-- An old date can be recovered, but the original viewing time cannot.
insert into public.profile_activity(actor,kind,title,tmdb_id,media_type,value,happened_at,exact_time,dedupe)
select m.user_id,'watched',left(m.title,220),m.tmdb_id,m.media_type,m.my_rating,
  m.watched_at::timestamp at time zone 'UTC',false,'history:'||m.id
from public.movies m
where m.status='watched' and m.watched_at is not null and not coalesce(m.date_guess,false)
  and not exists(select 1 from public.profile_activity a where a.actor=m.user_id and a.tmdb_id=m.tmdb_id
    and a.media_type=m.media_type and a.kind='watched')
on conflict(actor,dedupe) do nothing;

create table if not exists public.profile_achievement_levels (
  actor uuid primary key references auth.users(id) on delete cascade,
  levels jsonb not null
);
alter table public.profile_achievement_levels enable row level security;
revoke all on public.profile_achievement_levels from public,anon,authenticated;

create or replace function public.profile_activity_achievements(p_levels jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare caller uuid:=auth.uid(); previous jsonb; merged jsonb; item record; prior integer; level_now integer; title_now text;
begin
  if caller is null or p_levels is null or jsonb_typeof(p_levels)<>'object' or octet_length(p_levels::text)>15000 then
    raise exception 'Invalid activity payload' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(caller::text,137));
  select levels into previous from public.profile_achievement_levels where actor=caller;
  merged:=coalesce(previous,'{}'::jsonb);
  for item in select key,value from jsonb_each(p_levels) loop
    if item.key !~ '^[a-z0-9_:-]{1,45}$' or jsonb_typeof(item.value)<>'object'
      or coalesce(item.value->>'level','') !~ '^[0-3]$' then continue; end if;
    level_now:=(item.value->>'level')::integer;
    prior:=coalesce((merged->>item.key)::integer,0);
    title_now:=left(btrim(coalesce(item.value->>'title','')),100);
    if level_now>prior and title_now<>'' then
      if previous is not null and previous ? item.key then
        insert into public.profile_activity(actor,kind,title,value,dedupe)
          values(caller,'achievement',title_now,level_now,'achievement:'||item.key||':'||level_now)
          on conflict(actor,dedupe) do nothing;
      end if;
    end if;
    merged:=jsonb_set(merged,array[item.key],to_jsonb(greatest(prior,level_now)));
  end loop;
  insert into public.profile_achievement_levels(actor,levels) values(caller,merged)
    on conflict(actor) do update set levels=excluded.levels;
end $$;

create or replace function public.profile_activity_feed(
 p_scope text default 'all',p_kind text default null,p_actor uuid default null,
 p_before_time timestamptz default null,p_before_id bigint default null
)
returns table(id bigint,actor uuid,nickname text,avatar text,kind text,title text,tmdb_id integer,
 media_type text,value integer,happened_at timestamptz,exact_time boolean)
language sql stable security definer set search_path='' as $$
 select a.id,a.actor,coalesce(nullif(left(btrim(p.display_name),60),''),'Кинозритель'),
   p.avatar_url,a.kind,a.title,a.tmdb_id,a.media_type,a.value,a.happened_at,a.exact_time
 from public.profile_activity a left join public.profiles p on p.user_id=a.actor
 where auth.uid() is not null
   and (p_actor is null or a.actor=p_actor)
   and (p_kind is null or a.kind=p_kind)
   and (p_before_time is null or p_before_id is null or (a.happened_at,a.id)<(p_before_time,p_before_id))
   and (
     (a.actor=auth.uid() and p_scope in ('all','mine')) or
     (a.actor<>auth.uid() and p_scope in ('all','friends') and coalesce(p.activity_visible,true) and public.is_friend(a.actor))
   )
 order by a.happened_at desc,a.id desc limit 25;
$$;
revoke all on function public.profile_activity_achievements(jsonb),
 public.profile_activity_feed(text,text,uuid,timestamptz,bigint) from public,anon,authenticated;
grant execute on function public.profile_activity_achievements(jsonb),
 public.profile_activity_feed(text,text,uuid,timestamptz,bigint) to authenticated;

alter table public.site_feedback drop constraint if exists site_feedback_status_check;
alter table public.site_feedback add constraint site_feedback_status_check
  check(status in ('open','planned','fixed','closed','interesting','accepted','need_details'));
alter table public.feedback_messages drop constraint if exists feedback_messages_status_check;
alter table public.feedback_messages add constraint feedback_messages_status_check
  check(status in ('open','planned','fixed','closed','interesting','accepted','need_details'));

create or replace function public.feedback_append(p_ticket uuid,p_id uuid,p_actor text,p_message text,p_status text)
returns void language plpgsql security definer set search_path='' as $$
declare content text:=nullif(btrim(p_message),''); row_status text; ticket_kind text;
begin
  if p_id is null or p_actor is null or p_actor not in ('admin','user') or
    (p_status is not null and (p_actor<>'admin' or p_status not in ('open','planned','fixed','closed','interesting','accepted','need_details'))) or
    (content is null and p_status is null) or length(content)>3000 then
    raise exception 'Invalid reply' using errcode='22023';
  end if;
  select status,kind into row_status,ticket_kind from public.site_feedback where id=p_ticket for update;
  if not found then raise exception 'Ticket not found' using errcode='42501'; end if;
  if exists(select 1 from public.feedback_messages where id=p_id and ticket_id=p_ticket and actor=p_actor) then return; end if;
  if p_actor='user' and row_status='closed' then raise exception 'Ticket closed' using errcode='22023'; end if;
  if ticket_kind<>'idea' and p_status in ('interesting','accepted') then raise exception 'Idea status required' using errcode='22023'; end if;
  if p_status is not null and p_status=row_status and content is null then return; end if;
  content:=coalesce(content,case p_status when 'planned' then 'Займусь этим' when 'fixed' then case when ticket_kind='idea' then 'Добавлено' else 'Исправлено' end
    when 'closed' then 'Заявка закрыта' when 'interesting' then 'Интересно'
    when 'accepted' then 'Будет добавлено' when 'need_details' then 'Нужны подробности'
    else 'Заявка открыта снова' end);
  insert into public.feedback_messages(id,ticket_id,actor,body,status) values(p_id,p_ticket,p_actor,content,p_status);
  update public.site_feedback set updated_at=now(),status=coalesce(p_status,row_status) where id=p_ticket;
  perform public.feedback_enqueue(p_ticket,case p_actor when 'admin' then 'user' else 'admin' end,content);
end $$;
revoke all on function public.feedback_append(uuid,uuid,text,text,text) from public,anon,authenticated;

-- Earlier deployments relying on default grants might have missed the voting grant.
do $$begin
  if to_regclass('public.pair_votes') is not null then
    grant select,insert,update,delete on public.pair_votes to authenticated;
  end if;
end$$;
commit;
