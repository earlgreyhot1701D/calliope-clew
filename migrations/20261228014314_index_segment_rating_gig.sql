-- Job: Add the missing index for the segment_rating to gig foreign key that db lint flagged (unindexed_foreign_keys).

create index segment_rating_gig_idx on public.segment_rating (gig_id, owner_id);
