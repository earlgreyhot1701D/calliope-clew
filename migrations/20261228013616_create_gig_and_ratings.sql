-- Job: Create the gig and segment_rating tables, owner-only; a rating row means the segment was used at that gig.

create table public.gig (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid(),
  talk_id uuid not null,
  version_id uuid not null,
  venue text not null check (char_length(venue) between 1 and 60),
  date date not null,
  minutes integer not null check (minutes between 1 and 240),
  audience text not null check (char_length(audience) between 1 and 60),
  rating smallint not null check (rating between 1 and 5),
  note text not null default '' check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (talk_id, owner_id) references public.talk (id, owner_id) on delete cascade,
  foreign key (version_id, owner_id) references public.version (id, owner_id) on delete cascade
);
create index gig_owner_id_idx on public.gig (owner_id);
create index gig_talk_idx on public.gig (talk_id, owner_id);
create index gig_version_idx on public.gig (version_id, owner_id);

alter table public.gig enable row level security;
create policy own_select on public.gig for select to authenticated using ((select auth.uid()) = owner_id);
create policy own_insert on public.gig for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy own_update on public.gig for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy own_delete on public.gig for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.gig to authenticated;

create table public.segment_rating (
  owner_id text not null default auth.uid(),
  gig_id uuid not null,
  segment_id uuid not null,
  rating smallint check (rating is null or rating between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (gig_id, segment_id),
  foreign key (gig_id, owner_id) references public.gig (id, owner_id) on delete cascade,
  foreign key (segment_id, owner_id) references public.segment (id, owner_id) on delete cascade
);
create index segment_rating_owner_id_idx on public.segment_rating (owner_id);
create index segment_rating_segment_idx on public.segment_rating (segment_id, owner_id);

alter table public.segment_rating enable row level security;
create policy own_select on public.segment_rating for select to authenticated using ((select auth.uid()) = owner_id);
create policy own_insert on public.segment_rating for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy own_update on public.segment_rating for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy own_delete on public.segment_rating for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.segment_rating to authenticated;
