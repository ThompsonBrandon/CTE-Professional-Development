-- Documents table updates + RLS
alter table documents
  add column if not exists created_at timestamptz default now();

alter table documents enable row level security;

-- Allow teachers to see only their own curriculum uploads
create policy "documents_select_own_curriculum"
  on documents
  for select
  using (
    (metadata->>'type') = 'curriculum'
    and (metadata->>'user_id') = auth.uid()::text
  );

create policy "documents_delete_own_curriculum"
  on documents
  for delete
  using (
    (metadata->>'type') = 'curriculum'
    and (metadata->>'user_id') = auth.uid()::text
  );
