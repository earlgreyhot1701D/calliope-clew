-- Job: Create the server-only usage_counter table: RLS on, no policy and no grant, so only server code can reach it.

create table public.usage_counter (
  day date not null,
  scope text not null check (char_length(scope) between 1 and 128),
  count integer not null default 0 check (count >= 0),
  primary key (day, scope)
);

alter table public.usage_counter enable row level security;
-- No policies and no grants on purpose: speakers and anonymous visitors must never read or write counters.
