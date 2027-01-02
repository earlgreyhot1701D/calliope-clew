-- Job: Check and count every model-call limit in one statement, for the server's service_role only; usage_counter keeps no grant.
-- Returns 0 when every scope is under its limit (and adds 1 to each), or the 1-based index of the first scope at its limit
-- (and adds nothing). Rows are locked in scope order so two requests at once cannot both slip through or deadlock.

create function public.take_model_call(p_day date, p_scopes text[], p_limits integer[]) returns integer
language plpgsql security invoker set search_path = '' as $$
declare
  i integer;
  v_count integer;
begin
  if p_scopes is null or p_limits is null or array_length(p_scopes, 1) is null
     or array_length(p_scopes, 1) <> array_length(p_limits, 1) then
    raise exception 'BAD_SCOPES';
  end if;
  delete from public.usage_counter where day < p_day - 2;
  insert into public.usage_counter (day, scope, count)
    select p_day, s, 0 from unnest(p_scopes) as s
    on conflict (day, scope) do nothing;
  perform 1 from public.usage_counter where day = p_day and scope = any (p_scopes) order by scope for update;
  for i in 1 .. array_length(p_scopes, 1) loop
    select c.count into v_count from public.usage_counter c where c.day = p_day and c.scope = p_scopes[i];
    if v_count >= p_limits[i] then
      return i;
    end if;
  end loop;
  update public.usage_counter set count = count + 1 where day = p_day and scope = any (p_scopes);
  return 0;
end
$$;
revoke execute on function public.take_model_call(date, text[], integer[]) from public, anon, authenticated;
grant execute on function public.take_model_call(date, text[], integer[]) to service_role;
