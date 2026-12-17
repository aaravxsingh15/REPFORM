-- REPFORM cloud backup & sync schema
-- Every row is private to its owner via row-level security.

create table if not exists public.sync_records (
  user_id    uuid    not null references auth.users(id) on delete cascade default auth.uid(),
  table_name text    not null check (table_name in ('customExercises','exerciseMeta','routines','folders','workouts','measurements','challenges','settings')),
  id         text    not null check (char_length(id) between 1 and 128),
  data       jsonb,
  updated_at bigint  not null,
  deleted    boolean not null default false,
  server_updated_at timestamptz not null default now(),
  primary key (user_id, table_name, id)
);

create index if not exists sync_records_user_server_idx on public.sync_records (user_id, server_updated_at);

alter table public.sync_records enable row level security;
alter table public.sync_records force row level security;

drop policy if exists "own rows select" on public.sync_records;
drop policy if exists "own rows insert" on public.sync_records;
drop policy if exists "own rows update" on public.sync_records;
drop policy if exists "own rows delete" on public.sync_records;
create policy "own rows select" on public.sync_records for select to authenticated using (user_id = auth.uid());
create policy "own rows insert" on public.sync_records for insert to authenticated with check (user_id = auth.uid());
create policy "own rows update" on public.sync_records for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows delete" on public.sync_records for delete to authenticated using (user_id = auth.uid());

revoke all on public.sync_records from anon;
grant select, insert, update, delete on public.sync_records to authenticated;

-- Keep server_updated_at authoritative so clients can pull incrementally.
create or replace function public.touch_sync_record() returns trigger language plpgsql as $$
begin new.server_updated_at := now(); return new; end $$;
drop trigger if exists sync_records_touch on public.sync_records;
create trigger sync_records_touch before insert or update on public.sync_records for each row execute function public.touch_sync_record();

-- Account deletion: a signed-in user may delete only their own auth user (cascades to their data).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  delete from public.sync_records where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
