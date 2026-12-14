-- The weekly review's record: one row each time the weekly-review function asks
-- the model, with the model's name, the tokens it used, the proposals that
-- passed the checks, the ones that did not and why, or the error.
-- The function reads it to allow one successful review per person every six days.
-- A signed-in person can read their own rows and nothing else. Nobody writes
-- through the API: only the function does, with the service role.
create table public.reviews (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  model text not null check (char_length(model) between 1 and 200),
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  proposals jsonb not null default '[]'::jsonb check (jsonb_typeof(proposals) = 'array'),
  rejected jsonb not null default '[]'::jsonb check (jsonb_typeof(rejected) = 'array'),
  error text check (error is null or char_length(error) <= 200)
);

create index reviews_user_created on public.reviews (user_id, created_at desc);

alter table public.reviews enable row level security;

create policy "Read own reviews" on public.reviews
  for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to authenticated;
grant select, insert on public.reviews to service_role;
