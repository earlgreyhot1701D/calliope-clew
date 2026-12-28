-- Job: Create the talk, version and paragraph tables, owner-only, with composite keys that stop cross-owner links.

create table public.talk (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid(),
  title text not null check (char_length(title) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index talk_owner_id_idx on public.talk (owner_id);

alter table public.talk enable row level security;
create policy own_select on public.talk for select to authenticated using ((select auth.uid()) = owner_id);
create policy own_insert on public.talk for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy own_update on public.talk for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy own_delete on public.talk for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.talk to authenticated;

create table public.version (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid(),
  talk_id uuid not null,
  number integer not null check (number >= 1),
  created_at timestamptz not null default now(),
  source_kind text not null check (source_kind in ('pptx', 'draft', 'both')),
  source_text text not null check (char_length(source_text) <= 100000),
  unique (id, owner_id),
  unique (talk_id, number),
  foreign key (talk_id, owner_id) references public.talk (id, owner_id) on delete cascade
);
create index version_owner_id_idx on public.version (owner_id);
create index version_talk_idx on public.version (talk_id, owner_id);

alter table public.version enable row level security;
create policy own_select on public.version for select to authenticated using ((select auth.uid()) = owner_id);
create policy own_insert on public.version for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy own_update on public.version for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy own_delete on public.version for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.version to authenticated;

create table public.paragraph (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid(),
  version_id uuid not null,
  index integer not null check (index >= 0),
  text text not null check (char_length(text) between 1 and 100000),
  origin text not null check (origin = 'draft' or origin ~ '^slide:[1-9][0-9]*$'),
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  unique (version_id, index),
  foreign key (version_id, owner_id) references public.version (id, owner_id) on delete cascade
);
create index paragraph_owner_id_idx on public.paragraph (owner_id);
create index paragraph_version_idx on public.paragraph (version_id, owner_id);

alter table public.paragraph enable row level security;
create policy own_select on public.paragraph for select to authenticated using ((select auth.uid()) = owner_id);
create policy own_insert on public.paragraph for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy own_update on public.paragraph for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy own_delete on public.paragraph for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.paragraph to authenticated;
