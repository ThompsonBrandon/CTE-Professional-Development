-- Curriculum upload summaries + admin-only news writes

create table if not exists admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);

create table if not exists curriculum_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  pathway_id text not null,
  source text not null,
  chunk_count int default 0,
  cew_tags jsonb default '[]'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, pathway_id, source)
);

alter table curriculum_uploads enable row level security;

create policy "curriculum_uploads_select_own"
  on curriculum_uploads
  for select
  using (auth.uid() = user_id);

create policy "curriculum_uploads_insert_own"
  on curriculum_uploads
  for insert
  with check (auth.uid() = user_id);

create policy "curriculum_uploads_update_own"
  on curriculum_uploads
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "curriculum_uploads_delete_own"
  on curriculum_uploads
  for delete
  using (auth.uid() = user_id);

-- Public read-only access to news documents; admin-only writes
alter table documents enable row level security;

create policy "documents_select_news_public"
  on documents
  for select
  using ((metadata->>'type') = 'news');

create policy "documents_insert_news_admin"
  on documents
  for insert
  with check (
    (metadata->>'type') = 'news'
    and auth.uid() in (select user_id from admin_users)
  );

create policy "documents_update_news_admin"
  on documents
  for update
  using (
    (metadata->>'type') = 'news'
    and auth.uid() in (select user_id from admin_users)
  )
  with check (
    (metadata->>'type') = 'news'
    and auth.uid() in (select user_id from admin_users)
  );

create policy "documents_delete_news_admin"
  on documents
  for delete
  using (
    (metadata->>'type') = 'news'
    and auth.uid() in (select user_id from admin_users)
  );
