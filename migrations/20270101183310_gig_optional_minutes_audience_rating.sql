-- Job: Let a backfilled gig leave minutes, audience and rating empty (PRD v0.12); the range checks still run when a value is present.
alter table public.gig alter column minutes drop not null;
alter table public.gig alter column audience drop not null;
alter table public.gig alter column rating drop not null;
