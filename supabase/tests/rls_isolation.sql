-- Run with: psql "$DATABASE_URL" -f supabase/tests/rls_isolation.sql  (against a local/staging Supabase)
-- Verifies user A cannot read or write user B's rows.
begin;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a','a@test.local'),('00000000-0000-0000-0000-00000000000b','b@test.local');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
insert into public.sync_records (table_name, id, data, updated_at) values ('workouts','w1','{}',1);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
do $$ begin
  if (select count(*) from public.sync_records) <> 0 then raise exception 'RLS FAIL: B can read A rows'; end if;
  begin
    insert into public.sync_records (user_id, table_name, id, data, updated_at) values ('00000000-0000-0000-0000-00000000000a','workouts','w2','{}',1);
    raise exception 'RLS FAIL: B inserted as A';
  exception when insufficient_privilege or check_violation then null; end;
  update public.sync_records set data = '{"x":1}' where id = 'w1';
  if found then raise exception 'RLS FAIL: B updated A row'; end if;
end $$;
set local role anon;
do $$ begin
  begin perform 1 from public.sync_records; raise exception 'RLS FAIL: anon can select';
  exception when insufficient_privilege then null; end;
end $$;
rollback;
select 'RLS isolation tests passed' as result;
