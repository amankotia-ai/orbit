-- Each signed-in person's Genome data, one row per document:
-- a workout ('w' + id), the running workout ('active') and preferences ('prefs').
-- The phone stays the source of truth offline and writes here when it has signal.
create table public.docs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 80),
  kind text not null check (kind in ('w', 'active', 'prefs')),
  upd bigint not null default 0,
  j jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.docs enable row level security;

-- A person can read and write only their own rows. Signed-out visitors get nothing.
create policy "Read own docs" on public.docs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own docs" on public.docs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own docs" on public.docs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own docs" on public.docs
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.docs from anon;
grant select, insert, update, delete on public.docs to authenticated;
