-- RLS isolation tests. Run against local Supabase (`supabase test db` style)
-- or paste into the SQL editor of a THROWAWAY local/dev project.
-- Proves: user B cannot read or modify user A's rows.

begin;
-- Create two test users in auth.users (local/dev only).
insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'owner-a@test.local', crypt('test-password', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'user-b@test.local', crypt('test-password', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated')
on conflict (id) do nothing;

-- Act as user A, insert a private document.
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
select set_config('role', 'authenticated', true);
insert into public.documents (user_id, title) values ('11111111-1111-1111-1111-111111111111', 'A private doc');

-- Act as user B: must see ZERO of A's documents, and updates must affect 0 rows.
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
do $$
declare n int;
begin
  select count(*) into n from public.documents;
  if n <> 0 then raise exception 'RLS FAIL: user B saw % document(s) belonging to A', n; end if;
  update public.documents set title = 'hijacked';
  if found then raise exception 'RLS FAIL: user B updated a row owned by A'; end if;
  delete from public.documents;
  if found then raise exception 'RLS FAIL: user B deleted a row owned by A'; end if;
  raise notice 'RLS isolation test passed for documents';
end $$;

rollback;
