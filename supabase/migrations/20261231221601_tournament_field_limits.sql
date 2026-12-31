-- Enforce in the database the limits the apps already apply in forms, so a
-- direct API call can't store oversized text or a short, guessable join code.
alter table public.tournaments
  add constraint tournaments_location_length check (char_length(location) <= 200),
  add constraint tournaments_description_length check (char_length(description) <= 2000),
  -- same alphabet as private.generate_join_code(): no 0/O, 1/I/L
  add constraint tournaments_join_code_format check (join_code ~ '^[A-HJKMNP-Z2-9]{6}$');
