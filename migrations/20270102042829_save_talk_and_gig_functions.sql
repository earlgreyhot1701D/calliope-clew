-- Job: Save a talk version or a gig with its ratings in one transaction, with the caller's rights so row-level security checks every row.
-- Both run as the signed-in speaker (security invoker): owner_id comes from each table's default auth.uid(),
-- and the owner-only insert and update policies check it. Any failed row rolls the whole call back.

create function public.save_talk_version(p jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  v_talk uuid;
  v_version uuid;
begin
  if jsonb_typeof(p->'talk') = 'object' then
    insert into public.talk (id, title, created_at)
      select x.id, x.title, x.created_at
      from jsonb_to_record(p->'talk') as x(id uuid, title text, created_at timestamptz);
  end if;
  insert into public.version (id, talk_id, number, created_at, source_kind, source_text)
    select x.id, x.talk_id, x.number, x.created_at, x.source_kind, x.source_text
    from jsonb_to_record(p->'version') as x(id uuid, talk_id uuid, number integer, created_at timestamptz, source_kind text, source_text text)
    returning id, talk_id into v_version, v_talk;
  insert into public.paragraph (id, version_id, index, text, origin)
    select x.id, x.version_id, x.index, x.text, x.origin
    from jsonb_to_recordset(p->'paragraphs') as x(id uuid, version_id uuid, index integer, text text, origin text);
  insert into public.segment (id, version_id, title, paragraph_ids, text, minutes, retired, replaces_segment_id)
    select x.id, x.version_id, x.title, x.paragraph_ids, x.text, x.minutes, x.retired, x.replaces_segment_id
    from jsonb_to_recordset(p->'segments') as x(id uuid, version_id uuid, title text, paragraph_ids uuid[], text text, minutes integer, retired boolean, replaces_segment_id uuid);
  insert into public.gig (id, talk_id, version_id, venue, date, minutes, audience, rating, note)
    select x.id, x.talk_id, x.version_id, x.venue, x.date, x.minutes, x.audience, x.rating, x.note
    from jsonb_to_recordset(coalesce(p->'gigs', '[]'::jsonb)) as x(id uuid, talk_id uuid, version_id uuid, venue text, date date, minutes integer, audience text, rating smallint, note text);
  insert into public.segment_rating (gig_id, segment_id, rating)
    select x.gig_id, x.segment_id, x.rating
    from jsonb_to_recordset(coalesce(p->'ratings', '[]'::jsonb)) as x(gig_id uuid, segment_id uuid, rating smallint);
  return jsonb_build_object('talkId', v_talk, 'versionId', v_version);
end
$$;
revoke execute on function public.save_talk_version(jsonb) from public, anon;
grant execute on function public.save_talk_version(jsonb) to authenticated;

create function public.save_gig(p jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := (p->'gig'->>'id')::uuid;
  v_rows integer;
begin
  if coalesce((p->>'edit')::boolean, false) then
    update public.gig g
      set talk_id = x.talk_id, version_id = x.version_id, venue = x.venue, date = x.date, minutes = x.minutes,
          audience = x.audience, rating = x.rating, note = x.note, outline_id = x.outline_id
      from jsonb_to_record(p->'gig') as x(talk_id uuid, version_id uuid, venue text, date date, minutes integer, audience text, rating smallint, note text, outline_id uuid)
      where g.id = v_id;
    get diagnostics v_rows = row_count;
    -- Another speaker's gig is invisible under row-level security, so it updates no row.
    if v_rows = 0 then
      raise exception 'GIG_NOT_FOUND';
    end if;
    delete from public.segment_rating where gig_id = v_id;
  else
    insert into public.gig (id, talk_id, version_id, venue, date, minutes, audience, rating, note, outline_id)
      select v_id, x.talk_id, x.version_id, x.venue, x.date, x.minutes, x.audience, x.rating, x.note, x.outline_id
      from jsonb_to_record(p->'gig') as x(talk_id uuid, version_id uuid, venue text, date date, minutes integer, audience text, rating smallint, note text, outline_id uuid);
  end if;
  insert into public.segment_rating (gig_id, segment_id, rating)
    select v_id, x.segment_id, x.rating
    from jsonb_to_recordset(coalesce(p->'ratings', '[]'::jsonb)) as x(segment_id uuid, rating smallint);
  return jsonb_build_object('gigId', v_id);
end
$$;
revoke execute on function public.save_gig(jsonb) from public, anon;
grant execute on function public.save_gig(jsonb) to authenticated;
