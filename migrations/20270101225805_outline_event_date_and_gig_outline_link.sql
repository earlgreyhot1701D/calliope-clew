-- Job: Block 6: an outline may carry its event date, and a gig may name the outline it came from (same owner only).
alter table public.outline add column event_date date;
alter table public.outline add constraint outline_id_owner_key unique (id, owner_id);
alter table public.gig add column outline_id uuid;
alter table public.gig add constraint gig_outline_fkey
  foreign key (outline_id, owner_id) references public.outline (id, owner_id) on delete set null (outline_id);
create index gig_outline_idx on public.gig (outline_id, owner_id);
