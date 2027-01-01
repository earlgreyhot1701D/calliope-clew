-- Job: Block 6: a segment may name the older segment it replaces (same owner only); deleting the older one clears the link.
alter table public.segment add column replaces_segment_id uuid;
alter table public.segment add constraint segment_replaces_fkey
  foreign key (replaces_segment_id, owner_id) references public.segment (id, owner_id) on delete set null (replaces_segment_id);
create index segment_replaces_idx on public.segment (replaces_segment_id, owner_id);
