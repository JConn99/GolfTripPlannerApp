-- Who can see and change what: Row Level Security, the join/claim/unlink RPCs and the guard triggers.
-- Runs with `supabase test db` against a throwaway local database; everything is rolled back at the end.
--
-- People (fixed ids so statements can refer to them):
--   ...0a organizer  ...0b admin  ...0c participant  ...0d guest (anonymous)
--   ...0e stranger   ...0f newcomer (claims a roster spot)
-- "Log in as X" = set the JWT claims that auth.uid() / auth.jwt() read, and switch to the authenticated role.

begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

-- ---------------------------------------------------------------------------
-- Setup (as the database owner, bypassing RLS)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data, is_anonymous) values
  ('00000000-0000-0000-0000-00000000000a', 'organizer@test.local', '{"full_name":"Olive Organizer"}', false),
  ('00000000-0000-0000-0000-00000000000b', 'admin@test.local',     '{"full_name":"Adam Admin"}',     false),
  ('00000000-0000-0000-0000-00000000000c', 'player@test.local',    '{"full_name":"Pat Player"}',     false),
  ('00000000-0000-0000-0000-00000000000d', null,                   '{"full_name":"Gus Guest"}',      true),
  ('00000000-0000-0000-0000-00000000000e', 'stranger@test.local',  '{"full_name":"Stan Stranger"}',  false),
  ('00000000-0000-0000-0000-00000000000f', 'newbie@test.local',    '{"full_name":"Nina Newbie"}',    false);

select is(
  (select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Olive Organizer',
  'New users get a profile with their full_name as display name'
);

-- Schema-wide guards: a new table without RLS, or a function opened to the wrong role, fails here.
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0,
  'Every table in the public schema has Row Level Security enabled'
);
select ok(not has_function_privilege('anon', 'public.join_tournament(text, text, uuid)', 'execute'), 'Signed-out visitors cannot call join_tournament');
select ok(not has_function_privilege('anon', 'public.unlink_member(uuid)', 'execute'), 'Signed-out visitors cannot call unlink_member');
select ok(not has_function_privilege('anon', 'private.is_tournament_admin(uuid)', 'execute'), 'Signed-out visitors cannot call the private helpers');
select ok(has_function_privilege('anon', 'public.tournament_preview(text)', 'execute'), 'Signed-out visitors can call tournament_preview');

-- ---------------------------------------------------------------------------
-- Creating a trip
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;

select lives_ok(
  $$ insert into public.tournaments (id, name, join_code) values ('10000000-0000-0000-0000-000000000001', 'Test Trip', 'TESTAB') $$,
  'A signed-in user can create a trip'
);
select is(
  (select count(*)::int from public.tournament_members
   where tournament_id = '10000000-0000-0000-0000-000000000001' and role = 'organizer'
     and user_id = '00000000-0000-0000-0000-00000000000a'),
  1,
  'The creator becomes the trip''s one Organizer'
);
select throws_ok(
  $$ insert into public.tournaments (name, created_by) values ('Sneaky', '00000000-0000-0000-0000-00000000000c') $$,
  '42501', null,
  'Nobody can create a trip in someone else''s name'
);

-- A guest (anonymous user) can't create trips.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated","is_anonymous":true}', true);
select throws_ok(
  $$ insert into public.tournaments (name) values ('Guest trip') $$,
  '42501', null,
  'Guests cannot create trips'
);

-- ---------------------------------------------------------------------------
-- Joining with the join code
-- ---------------------------------------------------------------------------
select lives_ok($$ select public.join_tournament('testab', 'Gus') $$, 'A guest can join with the code (case-insensitive)');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated","is_anonymous":false}', true);
select lives_ok($$ select public.join_tournament('TESTAB') $$, 'A signed-in user can join with the code');
select lives_ok($$ select public.join_tournament('TESTAB') $$, 'Joining twice is harmless');
select throws_like($$ select public.join_tournament('ZZZZZZ') $$, '%Invalid join code%', 'A wrong code is rejected');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","is_anonymous":false}', true);
select lives_ok($$ select public.join_tournament('TESTAB') $$, 'The future admin joins');

reset role;
-- Remember the Organizer's roster row id, so tests can target it even as users who can't see it.
select set_config('test.organizer_member',
  (select id::text from public.tournament_members where role = 'organizer' and tournament_id = '10000000-0000-0000-0000-000000000001'),
  true);
select is(
  (select count(*)::int from public.tournament_members where tournament_id = '10000000-0000-0000-0000-000000000001'),
  4,
  'Organizer, guest, participant and admin are all on the roster (no duplicate from joining twice)'
);

-- The organizer makes one member an Admin.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select lives_ok(
  $$ update public.tournament_members set role = 'admin'
     where tournament_id = '10000000-0000-0000-0000-000000000001' and user_id = '00000000-0000-0000-0000-00000000000b' $$,
  'The organizer can make a member an Admin'
);

-- ---------------------------------------------------------------------------
-- A stranger (signed in, not on the trip) sees nothing
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated","is_anonymous":false}', true);
select is((select count(*)::int from public.tournaments), 0, 'A stranger cannot see the trip');
select is((select count(*)::int from public.tournament_members), 0, 'A stranger cannot see the roster');
select is(
  (select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  0,
  'A stranger cannot see members'' profiles'
);
update public.tournaments set name = 'Hacked by stranger' where id = '10000000-0000-0000-0000-000000000001';
delete from public.tournaments where id = '10000000-0000-0000-0000-000000000001';
select throws_ok(
  $$ insert into public.tournament_members (tournament_id, display_name) values ('10000000-0000-0000-0000-000000000001', 'Intruder') $$,
  '42501', null,
  'A stranger cannot add people to the roster'
);
select throws_like(
  $$ select public.unlink_member(current_setting('test.organizer_member')::uuid) $$,
  '%Not allowed%',
  'A stranger cannot free up roster spots'
);

reset role;
select is(
  (select name from public.tournaments where id = '10000000-0000-0000-0000-000000000001'),
  'Test Trip',
  'A stranger''s update and delete had no effect'
);

-- ---------------------------------------------------------------------------
-- A participant can see the trip but not change it
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select is((select count(*)::int from public.tournaments), 1, 'A participant can see the trip');
select is((select count(*)::int from public.tournament_members), 4, 'A participant can see the roster');
select is(
  (select count(*)::int from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  1,
  'A participant can see fellow members'' profiles'
);
update public.tournaments set name = 'Hacked by participant' where id = '10000000-0000-0000-0000-000000000001';
delete from public.tournaments where id = '10000000-0000-0000-0000-000000000001';
update public.tournament_members set handicap = 0 where user_id = '00000000-0000-0000-0000-00000000000b';
select throws_ok(
  $$ insert into public.tournament_members (tournament_id, display_name) values ('10000000-0000-0000-0000-000000000001', 'Extra') $$,
  '42501', null,
  'A participant cannot add roster spots'
);
select throws_ok(
  $$ insert into public.teams (tournament_id, name) values ('10000000-0000-0000-0000-000000000001', 'Rogue Team') $$,
  '42501', null,
  'A participant cannot create teams'
);
select throws_like(
  $$ select public.unlink_member((select id from public.tournament_members where user_id = '00000000-0000-0000-0000-00000000000d')) $$,
  '%Not allowed%',
  'A participant cannot free up someone else''s spot'
);
update public.tournament_members set role = 'admin' where user_id = '00000000-0000-0000-0000-00000000000c';
update public.profiles set display_name = 'Hacked' where id = '00000000-0000-0000-0000-00000000000a';
reset role;
select is(
  (select role::text from public.tournament_members where user_id = '00000000-0000-0000-0000-00000000000c'),
  'participant',
  'A participant cannot promote themselves to Admin'
);
select is(
  (select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Olive Organizer',
  'Nobody can edit someone else''s profile'
);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;

reset role;
select is(
  (select name from public.tournaments where id = '10000000-0000-0000-0000-000000000001'),
  'Test Trip',
  'A participant''s trip update and delete had no effect'
);
select is(
  (select handicap from public.tournament_members where user_id = '00000000-0000-0000-0000-00000000000b'),
  null::numeric,
  'A participant cannot edit other members'
);

-- A guest is a participant too: can see, can't edit.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated","is_anonymous":true}', true);
set local role authenticated;
select is((select count(*)::int from public.tournaments), 1, 'A guest on the trip can see it');
update public.tournaments set name = 'Hacked by guest' where id = '10000000-0000-0000-0000-000000000001';
reset role;
select is(
  (select name from public.tournaments where id = '10000000-0000-0000-0000-000000000001'),
  'Test Trip',
  'A guest cannot edit the trip'
);

-- ---------------------------------------------------------------------------
-- An Admin manages the trip, but can't take it over
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select lives_ok(
  $$ update public.tournaments set location = 'Myrtle Beach, SC' where id = '10000000-0000-0000-0000-000000000001' $$,
  'An admin can edit trip details'
);
select lives_ok(
  $$ insert into public.tournament_members (id, tournament_id, display_name, handicap)
     values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Rory Roster', 12.4) $$,
  'An admin can add a roster spot before the person joins'
);
select throws_like(
  $$ update public.tournament_members set role = 'admin' where id = '20000000-0000-0000-0000-000000000001' $$,
  '%Only joined members can be Admins%',
  'A roster spot nobody has claimed cannot be an Admin'
);
select throws_like(
  $$ insert into public.tournament_members (tournament_id, user_id, display_name)
     values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000e', 'Forced In') $$,
  '%join with a join code%',
  'An admin cannot attach someone else''s account to the roster'
);
select throws_like(
  $$ update public.tournament_members set role = 'participant'
     where tournament_id = '10000000-0000-0000-0000-000000000001' and role = 'organizer' $$,
  '%organizer role cannot be assigned or removed%',
  'An admin cannot demote the Organizer'
);
select throws_like(
  $$ update public.tournament_members set role = 'organizer' where user_id = '00000000-0000-0000-0000-00000000000b' $$,
  '%organizer role cannot be assigned or removed%',
  'An admin cannot make themselves Organizer'
);
select throws_like(
  $$ update public.tournament_members set user_id = '00000000-0000-0000-0000-00000000000e' where id = '20000000-0000-0000-0000-000000000001' $$,
  '%user_id cannot be changed directly%',
  'An admin cannot attach an account to a roster spot by editing it'
);
select throws_like(
  $$ update public.tournament_members set tournament_id = '10000000-0000-0000-0000-000000000002' where id = '20000000-0000-0000-0000-000000000001' $$,
  '%tournament_id cannot be changed%',
  'A roster row cannot be moved to another trip'
);
select throws_like(
  $$ update public.tournaments set created_by = '00000000-0000-0000-0000-00000000000b' where id = '10000000-0000-0000-0000-000000000001' $$,
  '%created_by cannot be changed%',
  'An admin cannot make themselves the trip''s creator'
);
delete from public.tournament_members where tournament_id = '10000000-0000-0000-0000-000000000001' and role = 'organizer';
delete from public.tournaments where id = '10000000-0000-0000-0000-000000000001';

reset role;
select is(
  (select location from public.tournaments where id = '10000000-0000-0000-0000-000000000001'),
  'Myrtle Beach, SC',
  'The admin''s edit was saved'
);
select is(
  (select count(*)::int from public.tournament_members where tournament_id = '10000000-0000-0000-0000-000000000001' and role = 'organizer'),
  1,
  'An admin cannot remove the Organizer or delete the trip'
);

-- Teams: admins create them, up to 8, one captain each.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select lives_ok(
  $$ insert into public.teams (tournament_id, name, sort_order)
     select '10000000-0000-0000-0000-000000000001', 'Team ' || n, n from generate_series(1, 8) as n $$,
  'An admin can create up to 8 teams'
);
select throws_ok(
  $$ insert into public.teams (tournament_id, name) values ('10000000-0000-0000-0000-000000000001', 'Team 9') $$,
  '23514', 'A tournament can have at most 8 teams',
  'A ninth team is refused'
);
select throws_like(
  $$ update public.teams set tournament_id = '10000000-0000-0000-0000-000000000002' where name = 'Team 8' $$,
  '%tournament_id cannot be changed%',
  'A team cannot be moved to another trip'
);
select lives_ok(
  $$ update public.tournament_members
     set team_id = (select id from public.teams where name = 'Team 1'), is_captain = true
     where user_id = '00000000-0000-0000-0000-00000000000c' $$,
  'An admin can put a player on a team as captain'
);
select throws_ok(
  $$ update public.tournament_members
     set team_id = (select id from public.teams where name = 'Team 1'), is_captain = true
     where user_id = '00000000-0000-0000-0000-00000000000d' $$,
  '23505', null,
  'A team can only have one captain'
);
update public.tournament_members set team_id = null where user_id = '00000000-0000-0000-0000-00000000000c';
reset role;
select is(
  (select is_captain from public.tournament_members where user_id = '00000000-0000-0000-0000-00000000000c'),
  false,
  'Taking a player off their team clears the captain flag'
);

-- ---------------------------------------------------------------------------
-- Signed out: preview and open spots work, joining doesn't
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(
  (select name from public.tournament_preview('TESTAB')),
  'Test Trip',
  'Anyone with the code sees the trip preview'
);
select is(
  (select count(*)::int from public.tournament_open_spots('TESTAB')),
  1,
  'Anyone with the code sees the unclaimed roster spots (only placeholders, never joined members)'
);
select throws_ok(
  $$ select public.join_tournament('TESTAB') $$,
  '42501', null,
  'Signed-out visitors cannot join (they become a guest first)'
);
select is((select count(*)::int from public.tournaments), 0, 'Signed-out visitors cannot read trips directly');
select is((select count(*)::int from public.tournament_members), 0, 'Signed-out visitors cannot read rosters directly');
select is((select count(*)::int from public.teams), 0, 'Signed-out visitors cannot read teams');
select is((select count(*)::int from public.profiles), 0, 'Signed-out visitors cannot read profiles');
select is((select count(*)::int from public.tournament_preview('ZZZZZZ')), 0, 'A wrong code previews nothing');
select is((select count(*)::int from public.tournament_open_spots('ZZZZZZ')), 0, 'A wrong code lists no spots');

-- ---------------------------------------------------------------------------
-- Trips are isolated: being Organizer/Admin of one trip gives nothing on another
-- ---------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select lives_ok(
  $$ insert into public.tournaments (id, name, join_code) values ('10000000-0000-0000-0000-000000000002', 'Other Trip', 'TRPBBB') $$,
  'Someone else creates a second trip'
);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}', true);
select is((select count(*)::int from public.tournaments), 1, 'The Organizer of trip A sees only trip A');
update public.tournaments set name = 'Hacked by other organizer' where id = '10000000-0000-0000-0000-000000000002';
delete from public.tournaments where id = '10000000-0000-0000-0000-000000000002';

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","is_anonymous":false}', true);
select throws_ok(
  $$ insert into public.teams (tournament_id, name) values ('10000000-0000-0000-0000-000000000002', 'Sneaky Team') $$,
  '42501', null,
  'An admin of trip A cannot add teams to trip B'
);
select throws_ok(
  $$ insert into public.tournament_members (tournament_id, display_name) values ('10000000-0000-0000-0000-000000000002', 'Sneaky Player') $$,
  '42501', null,
  'An admin of trip A cannot add players to trip B'
);

reset role;
select is(
  (select name from public.tournaments where id = '10000000-0000-0000-0000-000000000002'),
  'Other Trip',
  'Trip B was untouched by trip A''s Organizer and Admin'
);

-- ---------------------------------------------------------------------------
-- Claiming a roster spot
-- ---------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select throws_like(
  $$ select public.join_tournament('TESTAB', null, current_setting('test.organizer_member')::uuid) $$,
  '%no longer available%',
  'Nobody can claim the Organizer''s row'
);
select lives_ok(
  $$ select public.join_tournament('TESTAB', null, '20000000-0000-0000-0000-000000000001') $$,
  'A newcomer can claim an open roster spot'
);
reset role;
select is(
  (select user_id::text from public.tournament_members where id = '20000000-0000-0000-0000-000000000001'),
  '00000000-0000-0000-0000-00000000000f',
  'The claimed spot is linked to the newcomer, keeping its handicap'
);

-- Someone not yet on the trip (existing members are never moved into a second spot: joining again is a no-op).
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select throws_like(
  $$ select public.join_tournament('TESTAB', null, '20000000-0000-0000-0000-000000000001') $$,
  '%no longer available%',
  'A claimed spot cannot be claimed again'
);

-- The admin frees up the spot (wrong person picked it).
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","is_anonymous":false}', true);
select lives_ok(
  $$ select public.unlink_member('20000000-0000-0000-0000-000000000001') $$,
  'An admin can free up a claimed spot'
);
select throws_like(
  $$ select public.unlink_member(current_setting('test.organizer_member')::uuid) $$,
  '%organizer can''t be unlinked%',
  'Nobody can unlink the Organizer'
);
reset role;
select is(
  (select user_id from public.tournament_members where id = '20000000-0000-0000-0000-000000000001'),
  null::uuid,
  'The freed spot is a placeholder again'
);

-- ---------------------------------------------------------------------------
-- Leaving, and deleting the trip
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
delete from public.tournament_members where user_id = '00000000-0000-0000-0000-00000000000c';
select is((select count(*)::int from public.tournaments), 0, 'A participant can leave, and then no longer sees the trip');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}', true);
delete from public.tournament_members where role = 'organizer';
reset role;
select is(
  (select count(*)::int from public.tournament_members
   where role = 'organizer' and tournament_id = '10000000-0000-0000-0000-000000000001'),
  1,
  'The Organizer cannot leave their own trip (they delete it instead)'
);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select lives_ok(
  $$ delete from public.tournaments where id = '10000000-0000-0000-0000-000000000001' $$,
  'The Organizer can delete the trip'
);
reset role;
select is(
  (select count(*)::int from public.tournament_members where tournament_id = '10000000-0000-0000-0000-000000000001')
  + (select count(*)::int from public.teams where tournament_id = '10000000-0000-0000-0000-000000000001'),
  0,
  'Deleting the trip removes its roster and teams'
);

select * from finish();
rollback;
