create table public.spike_note (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  body text not null check (char_length(body) <= 280),
  created_at timestamptz not null default now()
);
create index spike_note_owner_id_idx on public.spike_note (owner_id);
alter table public.spike_note enable row level security;
create policy "own_select" on public.spike_note for select to authenticated using ((select auth.uid()) = owner_id);
create policy "own_insert" on public.spike_note for insert to authenticated with check ((select auth.uid()) = owner_id);
grant select, insert on public.spike_note to authenticated;
