-- Prompt templates table + RLS policies
create table if not exists prompt_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  label text not null,
  goal text not null,
  created_at timestamptz default now()
);

alter table prompt_templates enable row level security;

create policy "prompt_templates_select_own"
  on prompt_templates
  for select
  using (auth.uid() = user_id);

create policy "prompt_templates_insert_own"
  on prompt_templates
  for insert
  with check (auth.uid() = user_id);

create policy "prompt_templates_update_own"
  on prompt_templates
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "prompt_templates_delete_own"
  on prompt_templates
  for delete
  using (auth.uid() = user_id);
