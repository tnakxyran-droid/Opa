create extension if not exists pgcrypto;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  level text,
  subject text,
  term text,
  framework text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vault_files (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  storage_path text not null,
  mime_type text,
  size_bytes bigint,
  extracted_text text,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  kind text not null default 'lesson-plan',
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.email_dispatches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid references public.documents(id) on delete set null,
  recipient text not null,
  status text not null default 'queued',
  provider_message_id text,
  created_at timestamptz not null default now()
);

alter table public.workspaces enable row level security;
alter table public.vault_files enable row level security;
alter table public.documents enable row level security;
alter table public.document_versions enable row level security;
alter table public.email_dispatches enable row level security;

create policy "workspace owner access" on public.workspaces
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "vault owner access" on public.vault_files
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "document owner access" on public.documents
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "version owner access" on public.document_versions
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "email owner access" on public.email_dispatches
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

insert into storage.buckets (id, name, public)
values ('vault-files', 'vault-files', false)
on conflict (id) do nothing;

create policy "vault file owner read" on storage.objects
  for select using (bucket_id = 'vault-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "vault file owner write" on storage.objects
  for insert with check (bucket_id = 'vault-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "vault file owner update" on storage.objects
  for update using (bucket_id = 'vault-files' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "vault file owner delete" on storage.objects
  for delete using (bucket_id = 'vault-files' and (storage.foldername(name))[1] = auth.uid()::text);
