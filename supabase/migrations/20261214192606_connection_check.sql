-- A temporary table to confirm the app can read from the project.
create table public.todos (
  id bigint generated always as identity primary key,
  title text not null
);

alter table public.todos enable row level security;

-- Anyone may read. Nobody may write through the API.
create policy "Anyone can read todos" on public.todos
  for select to anon, authenticated using (true);
grant select on public.todos to anon, authenticated;

insert into public.todos (title) values ('Connected to Genome');
