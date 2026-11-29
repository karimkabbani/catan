-- v-NEXT (turn timer with auto-pass). Lets guests (and a stand-in host) see the host's turn-timer choice in the
-- lobby, the way migrate-whostarts.sql did for "who starts". Run once on the Catan Supabase project. Idempotent.
-- Purely additive: older clients never send `tc` (stored as null) and ignore the extra column in the roster.
-- Before this runs, the app still works: the host's own choice applies, guests just don't see it in the lobby.
-- tc = 'a30' | 'y45' | 'n60' …: a = auto (on for 5-6 players), y = on, n = off; then the seconds per turn.

alter table public.lobby_presence add column if not exists tc text;

create or replace function public.presence_beat(p jsonb)
  returns void language plpgsql security definer set search_path = public as $$
begin
  if p is null or coalesce(p->>'id', '') = '' then return; end if;
  insert into lobby_presence (id, name, avatar, pref, mode, ready_at, table_code, created, target, ws, tc, at)
  values (
    p->>'id', left(p->>'name', 40), case when char_length(p->>'avatar') <= 200000 then p->>'avatar' end, p->>'pref', left(p->>'mode', 12),
    coalesce((p->>'readyAt')::bigint, 0), p->>'table', p->>'created', (p->>'target')::int, left(p->>'ws', 8), left(p->>'tc', 6), now()
  )
  on conflict (id) do update set
    name = excluded.name, avatar = excluded.avatar, pref = excluded.pref, mode = excluded.mode,
    ready_at = excluded.ready_at, table_code = excluded.table_code, created = excluded.created,
    target = excluded.target, ws = excluded.ws, tc = excluded.tc, at = now();
end $$;

-- the roster gains the column; a changed return type needs drop + create
drop function if exists public.presence_list();
create function public.presence_list()
  returns table (id text, name text, avatar text, pref text, mode text, ready_at bigint,
                 table_code text, created text, target int, ws text, tc text, age_s numeric)
  language sql security definer set search_path = public as $$
  select id, name, avatar, pref, mode, ready_at, table_code, created, target, ws, tc,
         extract(epoch from (now() - at)) as age_s
  from lobby_presence
  where at > now() - interval '5 minutes';   -- backgrounded phones stay visible as away, not vanished
$$;

revoke all on function public.presence_beat(jsonb) from public;
revoke all on function public.presence_list() from public;
grant execute on function public.presence_beat(jsonb) to anon, authenticated;
grant execute on function public.presence_list() to anon, authenticated;
