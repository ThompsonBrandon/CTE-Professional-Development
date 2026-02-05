# CTE Network MVP

Minimal Next.js + Supabase starter for a teacher-facing CTE network.

## Quick Start
1. Copy `.env.example` to `.env.local` and set Supabase values.
2. Add `OPENAI_API_KEY` (and optionally `OPENAI_MODEL`) to `.env.local`.
3. Create the Supabase tables (see SQL below).
4. Run `npm install` and `npm run dev`.

## Demo Mode (No OpenAI Costs)
Set `DEMO_MODE=true` in `.env.local` to use built-in demo outputs and skip OpenAI calls.
This is ideal for pilot testing without any API usage.

## Access Gate (Password)
Set `GATE_PASSWORD` in `.env.local` (currently `MHSSpartans1908`) to require a single entry password.

## Ingest Curriculum/News (Vector)
1. Create a JSONL file like `data/documents.sample.jsonl`.
2. Run:
```bash
node scripts/ingest-documents.mjs data/documents.sample.jsonl
```
Each line must be:
```json
{"content":"...","metadata":{"type":"curriculum","pathway_id":"it","source":"Course Guide"}}
```

## Admin Ingest UI
Visit `/admin` while signed in, and ensure your email is listed in `ADMIN_EMAILS`.
For review/delete, visit `/admin/docs`.

## Admin Ingest Limits
- Max 200 documents per request.
- Max 8000 characters per document.
- Embeddings are batched in groups of 25.

## Supabase Schema (MVP)
```sql
-- Enable vector extension
create extension if not exists vector;

-- Users are managed by Supabase Auth. We store profiles separately.
create table if not exists profiles (
  id uuid primary key references auth.users(id),
  full_name text,
  title text,
  pathway_ids text[] default '{}'
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid,
  author_name text,
  pathway_id text not null,
  secondary_pathway_id text,
  body text not null,
  category text default 'general',
  image_url text,
  image_path text,
  created_at timestamptz default now()
);

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade,
  author_id uuid,
  author_name text,
  body text not null,
  created_at timestamptz default now()
);

create table if not exists scenarios (
  id uuid primary key default gen_random_uuid(),
  pathway_id text not null,
  title text not null,
  summary text not null,
  created_at timestamptz default now()
);

create table if not exists prompt_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  label text not null,
  goal text not null,
  created_at timestamptz default now()
);

-- RLS for prompt_templates (teachers can only see their own)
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

-- Vector store for curriculum + news + resources
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  metadata jsonb default '{}'::jsonb,
  embedding vector(1536),
  created_at timestamptz default now()
);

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

create table if not exists toolkits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  pathway_id text not null,
  title text not null,
  content text not null,
  created_at timestamptz default now()
);

-- Vector search function with metadata filter (e.g., pathway_id, type)
create or replace function match_documents(
  query_embedding vector(1536),
  match_count int,
  filter jsonb
)
returns table (
  id uuid,
  content text,
  metadata jsonb,
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    documents.id,
    documents.content,
    documents.metadata,
    1 - (documents.embedding <=> query_embedding) as similarity
  from documents
  where documents.metadata @> filter
  order by documents.embedding <=> query_embedding
  limit match_count;
end;
$$;
```

## Curriculum Upload
The API route `app/api/curriculum/upload/route.ts` supports PDF, DOCX, and TXT.
Uploads are chunked and embedded into the `documents` table with metadata:
`type=curriculum`, `pathway_id`, `source`, `user_id`.
Maximum file size is 5MB. This is teacher-facing and requires a signed-in session.

## Supabase Migration
Apply `supabase/migrations/20260204_prompt_templates_rls.sql` in your Supabase SQL editor or via CLI.
Apply `supabase/migrations/20260204_documents_rls.sql` to add RLS for curriculum uploads.
Apply `supabase/migrations/20260204_curriculum_uploads_and_news_rls.sql` for upload summaries and news RLS.
Apply `supabase/migrations/20260204_toolkits_rls.sql` for toolkits library access.

## Pennsylvania CEW Tags
The curriculum upload API tags text against Pennsylvania Career Education and Work (CEW) standards
(13.1–13.4) using keyword heuristics and stores tags in `metadata.cew_tags`.

## TODOs
- RLS policies restricting posts to authenticated teachers.
- Replace AI stub retrieval with vector search (pgvector).
- Add comments and sharing UX.
- Replace placeholder news with daily ingestion pipeline.
