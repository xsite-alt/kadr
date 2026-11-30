begin;

create table if not exists public.cinema_scores (
  player uuid not null references auth.users on delete cascade,
  game text not null,
  bucket date not null,
  score integer not null check (score between 1 and 100000),
  achieved_at timestamptz not null default now(),
  primary key (player, game, bucket)
);
create index if not exists cinema_scores_ranking on public.cinema_scores (game, bucket, score desc);
alter table public.cinema_scores enable row level security;
revoke all on public.cinema_scores from public, anon, authenticated;

create or replace function public.cinema_save_score(p_game text,p_score integer)
returns void language plpgsql security definer set search_path='' as $$
declare
  player_id uuid := auth.uid();
  week_bucket date := date_trunc('week',now() at time zone 'UTC')::date;
begin
  if player_id is null or p_game is null or p_game not in ('emojis','blur','crop','synopsis','cast','casting','odd-actor')
     or p_score is null or p_score not between 1 and 100000 then
    raise exception 'CINEMA_SCORE_INVALID';
  end if;
  insert into public.cinema_scores as scores (player,game,bucket,score)
  select player_id,p_game,b.bucket,p_score
  from (values (date '1970-01-01'),(week_bucket)) b(bucket)
  on conflict (player,game,bucket) do update
  set score=excluded.score,achieved_at=now() where scores.score<excluded.score;
end;
$$;

create or replace function public.cinema_leaderboard(p_game text,p_friends boolean,p_week boolean)
returns table(place bigint,nickname text,score integer,mine boolean)
language sql stable security definer set search_path='' as $$
  select rank() over (order by s.score desc),
    coalesce(nullif(btrim(left(p.display_name,60)),''),'Кинозритель'),
    s.score,s.player=auth.uid()
  from public.cinema_scores s
  left join public.profiles p on p.user_id=s.player
  where auth.uid() is not null and s.game=p_game
    and s.bucket=case when p_week then date_trunc('week',now() at time zone 'UTC')::date else date '1970-01-01' end
    and (not coalesce(p_friends,false) or s.player=auth.uid() or exists (
      select 1 from public.friendships f
      where f.user_a=least(auth.uid(),s.player) and f.user_b=greatest(auth.uid(),s.player)
    ))
  order by s.score desc,s.achieved_at,s.player
  limit 50;
$$;

create table if not exists public.cinema_rooms (
  code uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users on delete cascade,
  guest_id uuid references auth.users on delete cascade,
  type text not null check (type in ('duel','team')),
  game text not null,
  films integer[] not null check (cardinality(films)=6),
  created_at timestamptz not null default now(),
  host_score integer check (host_score between 0 and 6),
  guest_score integer check (guest_score between 0 and 6),
  round integer not null default 0 check (round between 0 and 6),
  team_score integer not null default 0 check (team_score between 0 and 6),
  last_good boolean
);
create index if not exists cinema_rooms_owner on public.cinema_rooms(host_id,created_at);
create index if not exists cinema_rooms_expiry on public.cinema_rooms(created_at);
alter table public.cinema_rooms enable row level security;
revoke all on public.cinema_rooms from public, anon, authenticated;

create or replace function public.cinema_room_json(r public.cinema_rooms,player_id uuid)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('code',r.code,'type',r.type,'game',r.game,'films',r.films,
    'host',r.host_id=player_id,'joined',r.guest_id is not null,
    'mine',case when r.host_id=player_id then r.host_score else r.guest_score end,
    'other',case when r.host_id=player_id then r.guest_score else r.host_score end,
    'round',r.round,'score',r.team_score,'last_good',r.last_good);
$$;

create or replace function public.cinema_create_room(p_type text,p_game text,p_films integer[])
returns uuid language plpgsql security definer set search_path='' as $$
declare
  player_id uuid := auth.uid();
  code_new uuid;
  deck constant integer[] := array[603,157336,27205,550,807,597,329,105,13,680,155,120,496243,244786,329865,438631,546554,11324,1124,335983];
begin
  if player_id is null or p_type is null or p_game is null or
    not ((p_type='duel' and p_game in ('emojis','crop','casting')) or (p_type='team' and p_game='double')) or
    p_films is null or cardinality(p_films)<>6 or not (p_films <@ deck) or
    (select count(distinct v) from unnest(p_films) v)<>6 then
    raise exception 'CINEMA_ROOM_INVALID';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(player_id::text,36));
  delete from public.cinema_rooms where created_at<now()-interval '7 days';
  if (select count(*) from public.cinema_rooms where host_id=player_id and created_at>now()-interval '1 hour')>=20 then
    raise exception 'CINEMA_ROOM_LIMIT';
  end if;
  insert into public.cinema_rooms (host_id,type,game,films)
  values(player_id,p_type,p_game,p_films) returning code into code_new;
  return code_new;
end;
$$;

create or replace function public.cinema_join_room(p_code uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  player_id uuid := auth.uid();
  room public.cinema_rooms;
begin
  if player_id is null then raise exception 'CINEMA_ROOM_MISSING'; end if;
  select * into room from public.cinema_rooms where code=p_code and created_at>=now()-interval '7 days';
  if not found then raise exception 'CINEMA_ROOM_MISSING'; end if;
  if room.host_id<>player_id and room.guest_id is distinct from player_id then
    if room.guest_id is not null then raise exception 'CINEMA_ROOM_FULL'; end if;
    update public.cinema_rooms set guest_id=player_id where code=p_code and guest_id is null returning * into room;
    if not found then
      select * into room from public.cinema_rooms where code=p_code;
      if not found then raise exception 'CINEMA_ROOM_MISSING'; end if;
      if room.guest_id is distinct from player_id then raise exception 'CINEMA_ROOM_FULL'; end if;
    end if;
  end if;
  return public.cinema_room_json(room,player_id);
end;
$$;

create or replace function public.cinema_finish_duel(p_code uuid,p_picks integer[])
returns integer language plpgsql security definer set search_path='' as $$
declare
  player_id uuid := auth.uid();
  room public.cinema_rooms;
  result integer;
begin
  select * into room from public.cinema_rooms where code=p_code and type='duel'
    and created_at>=now()-interval '7 days' and (host_id=player_id or guest_id=player_id) for update;
  if not found then raise exception 'CINEMA_ROOM_MISSING'; end if;
  result := case when room.host_id=player_id then room.host_score else room.guest_score end;
  if result is not null then return result; end if;
  if cardinality(p_picks) is distinct from cardinality(room.films) then raise exception 'CINEMA_SCORE_INVALID'; end if;
  select count(*) into result from unnest(room.films,p_picks) as pick(expected,picked) where expected=picked;
  if room.host_id=player_id then
    update public.cinema_rooms set host_score=result where code=p_code;
  else
    update public.cinema_rooms set guest_score=result where code=p_code;
  end if;
  return result;
end;
$$;

create or replace function public.cinema_team_guess(p_code uuid,p_round integer,p_pick integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  player_id uuid := auth.uid();
  room public.cinema_rooms;
  good boolean;
begin
  select * into room from public.cinema_rooms where code=p_code and type='team'
    and created_at>=now()-interval '7 days' and (host_id=player_id or guest_id=player_id) for update;
  if not found then raise exception 'CINEMA_ROOM_MISSING'; end if;
  if room.guest_id is null then raise exception 'CINEMA_ROOM_WAIT'; end if;
  if p_round is distinct from room.round or room.round>=cardinality(room.films) then
    raise exception 'CINEMA_ROOM_UPDATED';
  end if;
  good := room.films[room.round+1] is not distinct from p_pick;
  update public.cinema_rooms set round=round+1,last_good=good,
    team_score=team_score+case when good then 1 else 0 end where code=p_code returning * into room;
  return public.cinema_room_json(room,player_id);
end;
$$;

create table if not exists public.feedback_read_marks (
  ticket uuid primary key references public.site_feedback(id) on delete cascade,
  read_through timestamptz not null
);
alter table public.feedback_read_marks enable row level security;
revoke all on public.feedback_read_marks from public, anon, authenticated;
create index if not exists feedback_messages_unread_v36 on public.feedback_messages(ticket_id,created_at) where actor='admin';

create or replace function public.feedback_unread()
returns table(ticket uuid,unread bigint)
language sql stable security definer set search_path='' as $$
  select f.id,count(*)
  from public.site_feedback f
  join public.feedback_messages msg on msg.ticket_id=f.id and msg.actor='admin'
  left join public.feedback_read_marks mark on mark.ticket=f.id
  where f.user_id=auth.uid() and msg.created_at>coalesce(mark.read_through,'-infinity'::timestamptz)
  group by f.id;
$$;

create or replace function public.feedback_mark_read(p_ticket uuid,p_through timestamptz)
returns void language sql security definer set search_path='' as $$
  insert into public.feedback_read_marks as marks (ticket,read_through)
  select id,least(p_through,now()) from public.site_feedback
  where id=p_ticket and user_id=auth.uid() and p_through is not null
  on conflict (ticket) do update set read_through=greatest(marks.read_through,excluded.read_through);
$$;

revoke all on function public.cinema_room_json(public.cinema_rooms,uuid) from public, anon, authenticated;
revoke all on function public.cinema_save_score(text,integer), public.cinema_leaderboard(text,boolean,boolean),
  public.cinema_create_room(text,text,integer[]), public.cinema_join_room(uuid),
  public.cinema_finish_duel(uuid,integer[]), public.cinema_team_guess(uuid,integer,integer),
  public.feedback_unread(),public.feedback_mark_read(uuid,timestamptz) from public, anon, authenticated;
grant execute on function public.cinema_save_score(text,integer), public.cinema_leaderboard(text,boolean,boolean),
  public.cinema_create_room(text,text,integer[]), public.cinema_join_room(uuid),
  public.cinema_finish_duel(uuid,integer[]), public.cinema_team_guess(uuid,integer,integer),
  public.feedback_unread(),public.feedback_mark_read(uuid,timestamptz) to authenticated;

commit;
