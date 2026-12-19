-- AI Writer — initial schema
-- All tables carry user_id + RLS so a user can only ever see their own rows.

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- ── updated_at maintenance ────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled document',
  doc_type text not null default 'Document',
  content jsonb,
  outline jsonb,
  project_id uuid references public.projects(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','in_progress','complete','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_sections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  parent_id uuid references public.document_sections(id) on delete cascade,
  title text not null,
  order_index int not null default 0,
  content jsonb,
  status text not null default 'empty' check (status in ('empty','generating','done','error')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  label text,
  content jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  storage_path text,
  bucket text not null default 'uploads',
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0,
  kind text not null default 'upload' check (kind in ('upload','export')),
  extracted_text text,
  document_id uuid references public.documents(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  doc_type text not null default 'Document',
  description text,
  content jsonb,
  outline jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.saved_prompts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  operation text not null default 'custom',
  instruction text not null default '',
  options jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.research_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  query text not null default '',
  title text not null,
  url text not null,
  snippet text,
  published_at text,
  fetched_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.research_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_id uuid references public.research_sources(id) on delete set null,
  note text not null default '',
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.citations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_id uuid references public.research_sources(id) on delete set null,
  document_id uuid references public.documents(id) on delete set null,
  style text not null default 'APA',
  formatted_text text not null,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid references public.documents(id) on delete cascade,
  file_id uuid references public.files(id) on delete cascade,
  chunk_index int not null default 0,
  text text not null,
  embedding vector(1536),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  status text not null default 'queued' check (status in ('queued','running','done','error')),
  progress int not null default 0 check (progress between 0 and 100),
  result jsonb,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index documents_user_updated_idx on public.documents(user_id, updated_at desc);
create index document_sections_doc_order_idx on public.document_sections(document_id, order_index);
create index document_versions_doc_created_idx on public.document_versions(document_id, created_at desc);
create index files_user_created_idx on public.files(user_id, created_at desc);
create index research_sources_user_idx on public.research_sources(user_id, created_at desc);
create index jobs_user_status_idx on public.jobs(user_id, status);
create index document_chunks_embedding_idx on public.document_chunks using hnsw (embedding vector_cosine_ops);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['projects','documents','document_sections','document_versions','files','templates','saved_prompts','user_preferences','research_sources','research_notes','citations','document_chunks','jobs']
  loop
    execute format('create trigger set_updated_at_%s before update on public.%I for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- ── Row Level Security: owner-only on every table ─────────────────────────
do $$
declare t text;
begin
  foreach t in array array['projects','documents','document_sections','document_versions','files','templates','saved_prompts','user_preferences','research_sources','research_notes','citations','document_chunks','jobs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy owner_select_%s on public.%I for select to authenticated using (auth.uid() = user_id)', t, t);
    execute format('create policy owner_insert_%s on public.%I for insert to authenticated with check (auth.uid() = user_id)', t, t);
    execute format('create policy owner_update_%s on public.%I for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)', t, t);
    execute format('create policy owner_delete_%s on public.%I for delete to authenticated using (auth.uid() = user_id)', t, t);
  end loop;
end $$;

-- ── Storage buckets (private) + owner-folder policies ─────────────────────
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', false), ('exports', 'exports', false)
on conflict (id) do nothing;

create policy uploads_owner_select on storage.objects for select to authenticated
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy uploads_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy uploads_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);
create policy uploads_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'uploads' and (storage.foldername(name))[1] = auth.uid()::text);

create policy exports_owner_select on storage.objects for select to authenticated
  using (bucket_id = 'exports' and (storage.foldername(name))[1] = auth.uid()::text);
create policy exports_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'exports' and (storage.foldername(name))[1] = auth.uid()::text);
create policy exports_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'exports' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'exports' and (storage.foldername(name))[1] = auth.uid()::text);
create policy exports_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'exports' and (storage.foldername(name))[1] = auth.uid()::text);

-- ── Realtime for live job/document progress ───────────────────────────────
do $$
begin
  alter publication supabase_realtime add table public.jobs;
exception when duplicate_object then null; end $$;
do $$
begin
  alter publication supabase_realtime add table public.documents;
exception when duplicate_object then null; end $$;
