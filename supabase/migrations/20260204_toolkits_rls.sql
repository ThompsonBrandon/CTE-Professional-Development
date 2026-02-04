create table if not exists toolkits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  pathway_id text not null,
  title text not null,
  content text not null,
  created_at timestamptz default now()
);

alter table toolkits enable row level security;

create policy "toolkits_select_own"
  on toolkits
  for select
  using (auth.uid() = user_id);

create policy "toolkits_insert_own"
  on toolkits
  for insert
  with check (auth.uid() = user_id);

create policy "toolkits_update_own"
  on toolkits
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "toolkits_delete_own"
  on toolkits
  for delete
  using (auth.uid() = user_id);
