-- Job: Create the segment table, owner-only; text is built by code from its paragraphs and ids are checked in code.

create table public.segment (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid(),
  version_id uuid not null,
  title text not null check (char_length(title) between 1 and 60),
  paragraph_ids uuid[] not null check (cardinality(paragraph_ids) >= 1),
  text text not null check (char_length(text) between 1 and 100000),
  minutes integer not null check (minutes >= 1),
  retired boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (version_id, owner_id) references public.version (id, owner_id) on delete cascade
);
create index segment_owner_id_idx on public.segment (owner_id);
create index segment_version_idx on public.segment (version_id, owner_id);

alter table public.segment enable row level security;
create policy own_select on public.segment for select to authenticated using ((select auth.uid()) = owner_id);
create policy own_insert on public.segment for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy own_update on public.segment for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy own_delete on public.segment for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.segment to authenticated;
