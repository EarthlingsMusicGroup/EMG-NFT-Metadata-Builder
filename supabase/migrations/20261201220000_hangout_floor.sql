-- Earthlings HQ, phase 1.
-- Review this file, then apply it yourself. This change is not applied to the
-- hosted database by the pull request.
--
-- Closed beta: at most 25 allow-listed accounts. The existing admin role
-- (public.has_role / public.user_roles) is the only moderator. Admins may
-- enter before they take a seat on the list.
--
-- Realtime policies below cover only the private topic hangout:floor.
-- realtime.messages already has row security enabled and no other policies.
-- These policies do not grant access to any other topic.

create schema if not exists hangout_private;

revoke all on schema hangout_private from public;
grant usage on schema hangout_private to authenticated;

comment on schema hangout_private is
  'Helpers for the listening room. Not part of the Data API.';

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.hangout_room (
  id text primary key default 'floor',
  locked boolean not null default false,
  locked_at timestamptz,
  locked_by uuid,
  audio_mode text not null default 'playlist',
  stream_url text,
  updated_at timestamptz not null default now(),
  constraint hangout_room_singleton check (id = 'floor'),
  constraint hangout_room_audio_mode check (audio_mode in ('playlist', 'stream')),
  constraint hangout_room_stream_url check (
    stream_url is null or stream_url ~ '^https://'
  )
);

comment on table public.hangout_room is
  'Singleton floor. audio_mode playlist reads the BoomBox clock; stream plays stream_url.';

create table public.hangout_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  silhouette smallint not null default 0,
  color_slot smallint not null default 0,
  muted_until timestamptz,
  kicked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hangout_members_name_len check (char_length(btrim(display_name)) between 1 and 32),
  constraint hangout_members_silhouette check (silhouette between 0 and 2),
  constraint hangout_members_color check (color_slot between 0 and 7)
);

comment on table public.hangout_members is
  'Allow list for the closed beta. 25 seats. Moderation columns are admin-only.';

create table public.hangout_tickets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  admitted_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

comment on table public.hangout_tickets is
  'Who is inside. A lock keeps people whose ticket predates locked_at and whose last_seen is fresh.';

create table public.hangout_messages (
  id bigint generated always as identity primary key,
  room_id text not null default 'floor' references public.hangout_room (id),
  user_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid not null default gen_random_uuid(),
  author_name text not null default 'Listener',
  body text not null,
  created_at timestamptz not null default now(),
  removed_at timestamptz,
  removed_by uuid,
  constraint hangout_messages_body_len check (char_length(btrim(body)) between 1 and 500),
  constraint hangout_messages_client_unique unique (client_id)
);

comment on table public.hangout_messages is
  'Room text history. Author name is copied at insert. Bodies are not editable.';

create index hangout_messages_room_created_idx
  on public.hangout_messages (room_id, created_at desc);

create index hangout_messages_author_created_idx
  on public.hangout_messages (user_id, created_at desc);

insert into public.hangout_room (id) values ('floor');

-- ---------------------------------------------------------------------------
-- Helpers. SECURITY DEFINER so policies can read the allow list without
-- recursive row checks. Each one tests auth.uid() itself.
-- ---------------------------------------------------------------------------

create or replace function hangout_private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_role((select auth.uid()), 'admin'::public.app_role);
$$;

create or replace function hangout_private.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.hangout_members m
    where m.user_id = (select auth.uid())
      and (m.kicked_until is null or m.kicked_until <= now())
  );
$$;

create or replace function hangout_private.room_is_locked()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select r.locked from public.hangout_room r where r.id = 'floor'),
    false
  );
$$;

create or replace function hangout_private.holds_fresh_ticket()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.hangout_tickets t
    join public.hangout_room r on r.id = 'floor'
    where t.user_id = (select auth.uid())
      and t.last_seen > now() - interval '2 minutes'
      and r.locked
      and r.locked_at is not null
      and t.admitted_at <= r.locked_at
  );
$$;

create or replace function hangout_private.can_be_in_room()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select hangout_private.is_admin())
    or (
      (select hangout_private.is_active_member())
      and (
        not (select hangout_private.room_is_locked())
        or (select hangout_private.holds_fresh_ticket())
      )
    );
$$;

create or replace function hangout_private.can_speak()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select hangout_private.can_be_in_room())
    and (
      (select hangout_private.is_admin())
      or not exists (
        select 1
        from public.hangout_members m
        where m.user_id = (select auth.uid())
          and m.muted_until is not null
          and m.muted_until > now()
      )
    );
$$;

create or replace function hangout_private.moderation_unchanged(
  target uuid,
  new_muted timestamptz,
  new_kicked timestamptz
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.hangout_members m
    where m.user_id = target
      and m.user_id = (select auth.uid())
      and m.muted_until is not distinct from new_muted
      and m.kicked_until is not distinct from new_kicked
  );
$$;

create or replace function hangout_private.enforce_member_cap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(842174);
  if (select count(*) from public.hangout_members) >= 25 then
    raise exception 'The listening room list is full.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create or replace function hangout_private.stamp_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.display_name := btrim(new.display_name);
  new.updated_at := now();
  return new;
end;
$$;

create or replace function hangout_private.stamp_room()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.locked and not coalesce(old.locked, false) then
    new.locked_at := now();
    new.locked_by := (select auth.uid());
  elsif not new.locked then
    new.locked_at := null;
    new.locked_by := null;
  else
    new.locked_at := old.locked_at;
    new.locked_by := old.locked_by;
  end if;
  if new.audio_mode is distinct from old.audio_mode
     or new.stream_url is distinct from old.stream_url then
    if not (select hangout_private.is_admin()) then
      raise exception 'not allowed' using errcode = '42501';
    end if;
  end if;
  if new.locked is distinct from old.locked and not (select hangout_private.is_admin()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function hangout_private.prepare_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent boolean;
begin
  if tg_op = 'INSERT' then
    new.user_id := (select auth.uid());
    new.room_id := 'floor';
    new.body := btrim(new.body);
    new.removed_at := null;
    new.removed_by := null;
    select m.display_name into new.author_name
    from public.hangout_members m
    where m.user_id = new.user_id;
    if new.author_name is null then
      new.author_name := 'Listener';
    end if;
    select exists (
      select 1
      from public.hangout_messages existing
      where existing.user_id = new.user_id
        and existing.created_at > now() - interval '400 milliseconds'
    ) into recent;
    if recent then
      raise exception 'Slow down a little.' using errcode = 'check_violation';
    end if;
    return new;
  end if;

  if new.body is distinct from old.body
     or new.user_id is distinct from old.user_id
     or new.room_id is distinct from old.room_id
     or new.created_at is distinct from old.created_at
     or new.client_id is distinct from old.client_id
     or new.author_name is distinct from old.author_name
  then
    raise exception 'messages are not editable' using errcode = '42501';
  end if;
  if new.removed_at is not null and old.removed_at is null then
    if not (select hangout_private.is_admin()) then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    new.removed_by := (select auth.uid());
  end if;
  return new;
end;
$$;

create or replace function hangout_private.prepare_ticket()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.user_id := (select auth.uid());
    new.admitted_at := now();
    new.last_seen := now();
    return new;
  end if;
  new.user_id := old.user_id;
  new.admitted_at := old.admitted_at;
  new.last_seen := now();
  return new;
end;
$$;

create trigger hangout_members_cap
  before insert on public.hangout_members
  for each row execute function hangout_private.enforce_member_cap();

create trigger hangout_members_stamp
  before insert or update on public.hangout_members
  for each row execute function hangout_private.stamp_member();

create trigger hangout_room_stamp
  before update on public.hangout_room
  for each row execute function hangout_private.stamp_room();

create trigger hangout_messages_prepare
  before insert or update on public.hangout_messages
  for each row execute function hangout_private.prepare_message();

create trigger hangout_tickets_prepare
  before insert or update on public.hangout_tickets
  for each row execute function hangout_private.prepare_ticket();

-- ---------------------------------------------------------------------------
-- Caller-facing functions. Public schema so the Data API can see them.
-- Authorization is inside the function, not in user-editable metadata.
-- ---------------------------------------------------------------------------

create or replace function public.hangout_me()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  member public.hangout_members%rowtype;
  admin boolean;
  room public.hangout_room%rowtype;
  ticket public.hangout_tickets%rowtype;
  label text;
begin
  if uid is null then
    return jsonb_build_object('signed_in', false);
  end if;

  admin := public.has_role(uid, 'admin'::public.app_role);
  select * into member from public.hangout_members where user_id = uid;
  select * into room from public.hangout_room where id = 'floor';
  select * into ticket from public.hangout_tickets where user_id = uid;

  if member.user_id is null and not admin then
    return jsonb_build_object(
      'signed_in', true,
      'allowed', false,
      'admin', false
    );
  end if;

  label := member.display_name;
  if label is null then
    select split_part(u.email, '@', 1) into label
    from auth.users u
    where u.id = uid;
  end if;

  return jsonb_build_object(
    'signed_in', true,
    'allowed', admin or (member.user_id is not null and (member.kicked_until is null or member.kicked_until <= now())),
    'admin', admin,
    'display_name', coalesce(label, 'Listener'),
    'silhouette', coalesce(member.silhouette, 0),
    'color_slot', coalesce(member.color_slot, 0),
    'muted_until', member.muted_until,
    'kicked_until', member.kicked_until,
    'user_id', uid,
    'locked', coalesce(room.locked, false),
    'locked_at', room.locked_at,
    'admitted_at', ticket.admitted_at,
    'last_seen', ticket.last_seen
  );
end;
$$;

create or replace function public.hangout_invite_member(member_email text, member_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
  clean_name text := btrim(member_name);
begin
  if not public.has_role((select auth.uid()), 'admin'::public.app_role) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if clean_name is null or char_length(clean_name) < 1 or char_length(clean_name) > 32 then
    raise exception 'Name needs 1 to 32 characters.' using errcode = 'check_violation';
  end if;

  select u.id into target
  from auth.users u
  where lower(u.email) = lower(btrim(member_email));

  if target is null then
    raise exception 'No account uses that email yet.' using errcode = 'no_data_found';
  end if;

  insert into public.hangout_members (user_id, display_name)
  values (target, clean_name);
  return target;
exception
  when unique_violation then
    raise exception 'That account is already on the list.' using errcode = 'unique_violation';
end;
$$;

revoke all on function hangout_private.is_admin() from public;
revoke all on function hangout_private.is_active_member() from public;
revoke all on function hangout_private.room_is_locked() from public;
revoke all on function hangout_private.holds_fresh_ticket() from public;
revoke all on function hangout_private.can_be_in_room() from public;
revoke all on function hangout_private.can_speak() from public;
revoke all on function hangout_private.moderation_unchanged(uuid, timestamptz, timestamptz) from public;
revoke all on function hangout_private.enforce_member_cap() from public;
revoke all on function hangout_private.stamp_member() from public;
revoke all on function hangout_private.stamp_room() from public;
revoke all on function hangout_private.prepare_message() from public;
revoke all on function hangout_private.prepare_ticket() from public;
revoke all on function public.hangout_me() from public;
revoke all on function public.hangout_invite_member(text, text) from public;

grant execute on function hangout_private.is_admin() to authenticated;
grant execute on function hangout_private.is_active_member() to authenticated;
grant execute on function hangout_private.room_is_locked() to authenticated;
grant execute on function hangout_private.holds_fresh_ticket() to authenticated;
grant execute on function hangout_private.can_be_in_room() to authenticated;
grant execute on function hangout_private.can_speak() to authenticated;
grant execute on function hangout_private.moderation_unchanged(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.hangout_me() to authenticated;
grant execute on function public.hangout_invite_member(text, text) to authenticated;

revoke all on function public.hangout_me() from anon;
revoke all on function public.hangout_invite_member(text, text) from anon;

-- ---------------------------------------------------------------------------
-- Catalog seam. security_invoker so the existing read policies still apply.
-- The client sees track_key, never the source column name.
-- ---------------------------------------------------------------------------

create view public.hangout_boombox_tracks
with (security_invoker = true) as
select
  s.nft_id as track_key,
  s.song_title as title,
  s.artist,
  s.audio_url,
  s.duration_seconds::double precision as duration_seconds
from public.staked_nfts s
where s.is_active = true
  and s.audio_url <> '';

create view public.hangout_boombox_clock
with (security_invoker = true) as
select
  id,
  playlist,
  current_track_index,
  track_started_at,
  track_duration_seconds::double precision as track_duration_seconds,
  loop_generation,
  updated_at
from public.live_radio_state;

comment on view public.hangout_boombox_tracks is
  'Playable BoomBox tracks. Swap this view when the room moves to one stream URL.';

comment on view public.hangout_boombox_clock is
  'Shared BoomBox clock. Read only. The room does not write it.';

-- ---------------------------------------------------------------------------
-- Privileges and row security.
-- ---------------------------------------------------------------------------

alter table public.hangout_room enable row level security;
alter table public.hangout_members enable row level security;
alter table public.hangout_tickets enable row level security;
alter table public.hangout_messages enable row level security;

alter table public.hangout_room force row level security;
alter table public.hangout_members force row level security;
alter table public.hangout_tickets force row level security;
alter table public.hangout_messages force row level security;

revoke all on table public.hangout_room from public, anon;
revoke all on table public.hangout_members from public, anon;
revoke all on table public.hangout_tickets from public, anon;
revoke all on table public.hangout_messages from public, anon;
revoke all on table public.hangout_boombox_tracks from public, anon;
revoke all on table public.hangout_boombox_clock from public, anon;

grant select, update on table public.hangout_room to authenticated;
grant select, insert, update, delete on table public.hangout_members to authenticated;
grant select, insert, update, delete on table public.hangout_tickets to authenticated;
grant select, insert, update on table public.hangout_messages to authenticated;
grant usage, select on sequence public.hangout_messages_id_seq to authenticated;
grant select on table public.hangout_boombox_tracks to authenticated;
grant select on table public.hangout_boombox_clock to authenticated;

create policy hangout_room_select
  on public.hangout_room
  for select
  to authenticated
  using ((select hangout_private.can_be_in_room()) or (select hangout_private.is_admin()) or (select hangout_private.is_active_member()));

create policy hangout_room_update
  on public.hangout_room
  for update
  to authenticated
  using ((select hangout_private.is_admin()))
  with check ((select hangout_private.is_admin()));

create policy hangout_members_select
  on public.hangout_members
  for select
  to authenticated
  using (
    (select hangout_private.is_admin())
    or (select hangout_private.is_active_member())
    or user_id = (select auth.uid())
  );

create policy hangout_members_insert
  on public.hangout_members
  for insert
  to authenticated
  with check ((select hangout_private.is_admin()));

create policy hangout_members_update_self
  on public.hangout_members
  for update
  to authenticated
  using (user_id = (select auth.uid()) and (select hangout_private.is_active_member()))
  with check (
    user_id = (select auth.uid())
    and (select hangout_private.moderation_unchanged(user_id, muted_until, kicked_until))
  );

create policy hangout_members_update_admin
  on public.hangout_members
  for update
  to authenticated
  using ((select hangout_private.is_admin()))
  with check ((select hangout_private.is_admin()));

create policy hangout_members_delete
  on public.hangout_members
  for delete
  to authenticated
  using ((select hangout_private.is_admin()));

create policy hangout_tickets_select
  on public.hangout_tickets
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select hangout_private.is_admin())
    or (select hangout_private.can_be_in_room())
  );

create policy hangout_tickets_insert
  on public.hangout_tickets
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      (select hangout_private.is_admin())
      or (
        (select hangout_private.is_active_member())
        and not (select hangout_private.room_is_locked())
      )
    )
  );

create policy hangout_tickets_update
  on public.hangout_tickets
  for update
  to authenticated
  using (user_id = (select auth.uid()) and (select hangout_private.can_be_in_room()))
  with check (user_id = (select auth.uid()));

create policy hangout_tickets_delete
  on public.hangout_tickets
  for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select hangout_private.is_admin())
  );

create policy hangout_messages_select
  on public.hangout_messages
  for select
  to authenticated
  using (
    (select hangout_private.can_be_in_room())
    and (removed_at is null or (select hangout_private.is_admin()))
  );

create policy hangout_messages_insert
  on public.hangout_messages
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and room_id = 'floor'
    and (select hangout_private.can_speak())
  );

create policy hangout_messages_update
  on public.hangout_messages
  for update
  to authenticated
  using ((select hangout_private.is_admin()))
  with check ((select hangout_private.is_admin()));

-- Private channel hangout:floor. Other topics are untouched.
create policy hangout_floor_realtime_select
  on realtime.messages
  for select
  to authenticated
  using (
    (select realtime.topic()) = 'hangout:floor'
    and (select hangout_private.can_be_in_room())
  );

create policy hangout_floor_realtime_insert
  on realtime.messages
  for insert
  to authenticated
  with check (
    (select realtime.topic()) = 'hangout:floor'
    and (select hangout_private.can_be_in_room())
  );

alter table public.hangout_room replica identity full;
alter table public.hangout_members replica identity full;
alter table public.hangout_messages replica identity full;
alter table public.hangout_tickets replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.hangout_room;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.hangout_members;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.hangout_messages;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.hangout_tickets;
    exception when duplicate_object then null;
    end;
  end if;
end $$;
