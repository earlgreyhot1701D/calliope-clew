-- Job: Create the source and outline tables, owner-only; an outline has no link to a talk and survives a talk delete.

create table public.source (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid(),
  segment_id uuid not null,
  title text not null check (char_length(title) between 1 and 60),
  citation text not null check (char_length(citation) between 1 and 280),
  checked_on date not null,
  created_at timestamptz not null default now(),
  foreign key (segment_id, owner_id) references public.segment (id, owner_id) on delete cascade
);
create index source_owner_id_idx on public.source (owner_id);
create index source_segment_idx on public.source (segment_id, owner_id);

alter table public.source enable row level security;
create policy own_select on public.source for select to authenticated using ((select auth.uid()) = owner_id);
create policy own_insert on public.source for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy own_update on public.source for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy own_delete on public.source for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.source to authenticated;

create table public.outline (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid(),
  invite jsonb not null check (jsonb_typeof(invite) = 'object'),
  picks jsonb not null check (jsonb_typeof(picks) = 'array'),
  gaps jsonb not null check (jsonb_typeof(gaps) = 'array' and jsonb_array_length(gaps) <= 3),
  total_minutes integer not null check (total_minutes >= 0),
  created_at timestamptz not null default now()
);
create index outline_owner_id_idx on public.outline (owner_id);

alter table public.outline enable row level security;
create policy own_select on public.outline for select to authenticated using ((select auth.uid()) = owner_id);
create policy own_insert on public.outline for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy own_update on public.outline for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy own_delete on public.outline for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.outline to authenticated;
