-- Itinerary permissions and rules: who can see and change events and tee groups.
-- Runs with `supabase test db`; everything is rolled back at the end.
--   ...1a organizer  ...1b admin  ...1c participant  ...1d stranger (organizer of another trip)

begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users (id, email, raw_user_meta_data, is_anonymous) values
  ('00000000-0000-0000-0000-00000000001a', 'org@itin.local',      '{"full_name":"Ora Organizer"}', false),
  ('00000000-0000-0000-0000-00000000001b', 'admin@itin.local',    '{"full_name":"Abe Admin"}',     false),
  ('00000000-0000-0000-0000-00000000001c', 'player@itin.local',   '{"full_name":"Pia Player"}',    false),
  ('00000000-0000-0000-0000-00000000001d', 'stranger@itin.local', '{"full_name":"Sid Stranger"}',  false);

-- Trip A (organizer 1a) with an admin and a participant; trip B belongs to the stranger.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000001a","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
insert into public.tournaments (id, name, join_code) values ('30000000-0000-0000-0000-00000000000a', 'Trip A', 'ITNAAA');
insert into public.tournament_members (id, tournament_id, display_name)
  values ('31000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-00000000000a', 'Rory Roster');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000001b","role":"authenticated","is_anonymous":false}', true);
select public.join_tournament('ITNAAA');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000001c","role":"authenticated","is_anonymous":false}', true);
select public.join_tournament('ITNAAA');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000001d","role":"authenticated","is_anonymous":false}', true);
insert into public.tournaments (id, name, join_code) values ('30000000-0000-0000-0000-00000000000b', 'Trip B', 'ITNBBB');
insert into public.tournament_members (id, tournament_id, display_name)
  values ('31000000-0000-0000-0000-00000000000b', '30000000-0000-0000-0000-00000000000b', 'Bea Other');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000001a","role":"authenticated","is_anonymous":false}', true);
update public.tournament_members set role = 'admin' where user_id = '00000000-0000-0000-0000-00000000001b';

-- ---------------------------------------------------------------------------
-- Adding events
-- ---------------------------------------------------------------------------
select lives_ok(
  $$ insert into public.itinerary_items (id, tournament_id, kind, title, day, start_time)
     values ('32000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-00000000000a', 'tee_time', 'Pine Valley', '2027-04-10', '08:30') $$,
  'The Organizer can add a tee time'
);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000001b","role":"authenticated","is_anonymous":false}', true);
select lives_ok(
  $$ insert into public.itinerary_items (id, tournament_id, kind, title, day, start_time, location)
     values ('32000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-00000000000a', 'dinner', 'The Grill', '2027-04-10', '19:00', '1 Main St') $$,
  'An Admin can add a dinner'
);
select throws_ok(
  $$ insert into public.itinerary_items (tournament_id, title, day, start_time, end_time)
     values ('30000000-0000-0000-0000-00000000000a', 'Backwards', '2027-04-11', '10:00', '09:00') $$,
  '23514', null,
  'An event cannot end before it starts'
);
select throws_ok(
  $$ insert into public.itinerary_items (tournament_id, title, day) values ('30000000-0000-0000-0000-00000000000a', '', '2027-04-11') $$,
  '23514', null,
  'An event needs a name'
);
select throws_like(
  $$ update public.itinerary_items set tournament_id = '30000000-0000-0000-0000-00000000000b' where id = '32000000-0000-0000-0000-000000000002' $$,
  '%tournament_id cannot be changed%',
  'An event cannot be moved to another trip'
);
-- created_by is always whoever added it, whatever the client sends, and can't be changed.
insert into public.itinerary_items (id, tournament_id, title, day, created_by)
  values ('32000000-0000-0000-0000-000000000009', '30000000-0000-0000-0000-00000000000a', 'Spoof', '2027-04-12', '00000000-0000-0000-0000-00000000001c');
select is(
  (select created_by::text from public.itinerary_items where id = '32000000-0000-0000-0000-000000000009'),
  '00000000-0000-0000-0000-00000000001b',
  'created_by is set to the person who added the event, not what the client sent'
);
select throws_like(
  $$ update public.itinerary_items set created_by = '00000000-0000-0000-0000-00000000001a' where id = '32000000-0000-0000-0000-000000000009' $$,
  '%created_by cannot be changed%',
  'created_by cannot be changed'
);
delete from public.itinerary_items where id = '32000000-0000-0000-0000-000000000009';

-- ---------------------------------------------------------------------------
-- A participant sees the itinerary but cannot change it
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000001c","role":"authenticated","is_anonymous":false}', true);
select is((select count(*)::int from public.itinerary_items), 2, 'A participant sees the trip''s events');
select throws_ok(
  $$ insert into public.itinerary_items (tournament_id, title, day) values ('30000000-0000-0000-0000-00000000000a', 'My party', '2027-04-11') $$,
  '42501', null,
  'A participant cannot add events'
);
update public.itinerary_items set title = 'Hacked' where id = '32000000-0000-0000-0000-000000000001';
delete from public.itinerary_items where id = '32000000-0000-0000-0000-000000000002';
select throws_ok(
  $$ select public.set_tee_time_groups('32000000-0000-0000-0000-000000000001',
       '[["31000000-0000-0000-0000-000000000001"]]'::jsonb) $$,
  '42501', null,
  'A participant cannot set tee groups'
);
select throws_ok(
  $$ select public.set_tee_time_groups('32000000-0000-0000-0000-000000000001', '[]'::jsonb) $$,
  '42501', null,
  'A participant cannot clear tee groups either (refused, not a silent no-op)'
);
select throws_ok(
  $$ insert into public.tee_time_players (item_id, member_id, group_no)
     values ('32000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000001', 1) $$,
  '42501', null,
  'A participant cannot write tee groups directly'
);
reset role;
select is(
  (select title from public.itinerary_items where id = '32000000-0000-0000-0000-000000000001'),
  'Pine Valley',
  'A participant''s edit had no effect'
);
select is(
  (select count(*)::int from public.itinerary_items where tournament_id = '30000000-0000-0000-0000-00000000000a'),
  2,
  'A participant''s delete had no effect'
);

-- ---------------------------------------------------------------------------
-- A stranger (even an organizer of another trip) sees and changes nothing
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000001d","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select is((select count(*)::int from public.itinerary_items), 0, 'A stranger cannot see another trip''s events');
select throws_ok(
  $$ insert into public.itinerary_items (tournament_id, title, day) values ('30000000-0000-0000-0000-00000000000a', 'Crash', '2027-04-11') $$,
  '42501', null,
  'A stranger cannot add events to another trip'
);
select throws_like(
  $$ select public.set_tee_time_groups('32000000-0000-0000-0000-000000000001', '[]'::jsonb) $$,
  '%Not allowed%',
  'A stranger cannot touch another trip''s tee groups'
);

-- Signed-out visitors see nothing and can't call the function.
reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is((select count(*)::int from public.itinerary_items), 0, 'Signed-out visitors cannot read itineraries');
select is((select count(*)::int from public.tee_time_players), 0, 'Signed-out visitors cannot read tee groups');
reset role;
select ok(not has_function_privilege('anon', 'public.set_tee_time_groups(uuid, jsonb)', 'execute'), 'Signed-out visitors cannot call set_tee_time_groups');

-- ---------------------------------------------------------------------------
-- Tee groups (optional; set, replaced and cleared in one step)
-- ---------------------------------------------------------------------------
select set_config('test.admin_member', (select id::text from public.tournament_members where user_id = '00000000-0000-0000-0000-00000000001b'), true);
select set_config('test.player_member', (select id::text from public.tournament_members where user_id = '00000000-0000-0000-0000-00000000001c'), true);
select set_config('test.org_member', (select id::text from public.tournament_members where user_id = '00000000-0000-0000-0000-00000000001a'), true);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000001b","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select is(
  (select count(*)::int from public.tee_time_players where item_id = '32000000-0000-0000-0000-000000000001'),
  0,
  'A tee time can have no groups (they can be decided on the day)'
);
select lives_ok(
  format($$ select public.set_tee_time_groups('32000000-0000-0000-0000-000000000001', '[["%s","%s"],["%s","31000000-0000-0000-0000-000000000001"]]'::jsonb) $$,
    current_setting('test.org_member'), current_setting('test.admin_member'), current_setting('test.player_member')),
  'An Admin can set tee groups'
);
select is(
  (select array_agg(group_no order by group_no)::int[] from public.tee_time_players where item_id = '32000000-0000-0000-0000-000000000001'),
  array[1, 1, 2, 2],
  'Players are saved in their groups, numbered in order'
);
select lives_ok(
  format($$ select public.set_tee_time_groups('32000000-0000-0000-0000-000000000001', '[["%s"]]'::jsonb) $$, current_setting('test.player_member')),
  'Setting groups again replaces them'
);
select is(
  (select count(*)::int from public.tee_time_players where item_id = '32000000-0000-0000-0000-000000000001'),
  1,
  'Only the new groups remain'
);
select throws_ok(
  format($$ select public.set_tee_time_groups('32000000-0000-0000-0000-000000000001', '[["%s"],["%s"]]'::jsonb) $$,
    current_setting('test.player_member'), current_setting('test.player_member')),
  '23505', null,
  'A player cannot be in two groups of the same tee time'
);
select is(
  (select count(*)::int from public.tee_time_players where item_id = '32000000-0000-0000-0000-000000000001'),
  1,
  'A failed save leaves the previous groups untouched'
);
select throws_like(
  $$ select public.set_tee_time_groups('32000000-0000-0000-0000-000000000001', '[["31000000-0000-0000-0000-00000000000b"]]'::jsonb) $$,
  '%not on this trip%',
  'Players from another trip cannot be added to a tee group'
);
select throws_like(
  format($$ select public.set_tee_time_groups('32000000-0000-0000-0000-000000000002', '[["%s"]]'::jsonb) $$, current_setting('test.player_member')),
  '%Only tee times have groups%',
  'Only tee times have groups'
);
select lives_ok(
  $$ update public.itinerary_items set kind = 'event' where id = '32000000-0000-0000-0000-000000000001' $$,
  'A tee time can become another kind of event'
);
reset role;
select is(
  (select count(*)::int from public.tee_time_players where item_id = '32000000-0000-0000-0000-000000000001'),
  0,
  'Its tee groups are cleared when it stops being a tee time'
);

-- Removing a player from the roster removes them from tee groups; deleting the trip removes its itinerary.
update public.itinerary_items set kind = 'tee_time' where id = '32000000-0000-0000-0000-000000000001';
insert into public.tee_time_players (item_id, member_id, group_no)
  values ('32000000-0000-0000-0000-000000000001', '31000000-0000-0000-0000-000000000001', 1);
delete from public.tournament_members where id = '31000000-0000-0000-0000-000000000001';
select is(
  (select count(*)::int from public.tee_time_players where member_id = '31000000-0000-0000-0000-000000000001'),
  0,
  'Removing a player from the roster removes them from tee groups'
);
delete from public.tournaments where id = '30000000-0000-0000-0000-00000000000a';
select is(
  (select count(*)::int from public.itinerary_items where tournament_id = '30000000-0000-0000-0000-00000000000a'),
  0,
  'Deleting the trip removes its itinerary'
);

select * from finish();
rollback;
