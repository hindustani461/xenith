-- Install once in the chosen Supabase test project as its SQL owner.
-- The fm_ prefix isolates this pilot. A collision aborts the transaction.
begin;

create table public.fm_revision (
  singleton boolean primary key default true check (singleton),
  revision bigint not null default 0
);
insert into public.fm_revision default values;
alter table public.fm_revision enable row level security;
revoke all on public.fm_revision from public, anon, authenticated;

-- The same row shape as domain.js. Expose ownership columns for indexed RLS.
-- The sequence keeps crop items in exactly the order of the proposed terms.
create function public.fm_tables() returns text[] language sql immutable
set search_path = '' as $$
  select array['profiles','centres','crops','rates','offers','crop_items',
    'terms','messages','inspections','lots','orders','facilities',
    'bookings','disputes','history']::text[]
$$;
revoke all on function public.fm_tables() from public, anon, authenticated;

do $build$
declare t text;
begin
  foreach t in array public.fm_tables() loop
    execute format($ddl$
      create table public.fm_%1$s (
        seq bigint generated always as identity,
        data jsonb not null check (jsonb_typeof(data) = 'object'),
        id text generated always as (data->>'id') stored primary key,
        owner_id text generated always as (data->>'owner') stored,
        other_id text generated always as (data->>'other') stored
      );
      create index fm_%1$s_owner on public.fm_%1$s(owner_id);
      create index fm_%1$s_other on public.fm_%1$s(other_id);
      alter table public.fm_%1$s enable row level security;
      revoke all on public.fm_%1$s from public, anon, authenticated;
      grant select on public.fm_%1$s to authenticated;
    $ddl$,t);
  end loop;
end $build$;
alter table public.fm_profiles add constraint fm_known_role
  check ((data->>'role') in ('farmer','consumer','business','centre','storage','admin'));
alter table public.fm_profiles add column account uuid generated always as ((data->>'id')::uuid) stored references auth.users(id);
alter table public.fm_inspections add column offer_id text generated always as (data->>'offer') stored references public.fm_offers(id);
alter table public.fm_messages add column offer_id text generated always as (data->>'offer') stored references public.fm_offers(id);
alter table public.fm_terms add column offer_id text generated always as (data->>'offer') stored references public.fm_offers(id);
alter table public.fm_crop_items add column offer_id text generated always as (data->>'offer') stored references public.fm_offers(id);
alter table public.fm_bookings add column facility_id text generated always as (data->>'facility') stored references public.fm_facilities(id);

-- Read the current role from the managed profile, never from user-editable JWT metadata.
create function public.fm_role() returns text language sql stable security definer
set search_path = '' as $$
  select data->>'role' from public.fm_profiles
  where id=(select auth.uid())::text and data->>'active'='true'
$$;
revoke all on function public.fm_role() from public, anon;
grant execute on function public.fm_role() to authenticated;

create policy fm_my_profile on public.fm_profiles for select to authenticated
  using ((select public.fm_role())='admin' or
         ((select public.fm_role()) is not null and id=(select auth.uid())::text));
do $policies$
declare t text;
begin
  foreach t in array array['offers','crop_items','terms','messages','inspections',
                             'orders','bookings','disputes','history'] loop
    execute format($ddl$create policy fm_participants on public.fm_%s for select to authenticated
      using ((select public.fm_role())='admin' or
         ((select public.fm_role()) is not null and
         (owner_id=(select auth.uid())::text or other_id=(select auth.uid())::text)))$ddl$,t);
  end loop;
  foreach t in array array['centres','rates','crops','lots'] loop
    execute format('create policy fm_catalogue on public.fm_%s for select to authenticated
      using ((select public.fm_role()) is not null)',t);
  end loop;
end $policies$;
create policy fm_listings on public.fm_facilities for select to authenticated
  using ((select public.fm_role())='admin' or
    ((select public.fm_role()) is not null and
     (owner_id=(select auth.uid())::text or data->>'status'='Accepted')));

-- No browser write policies. Authenticated users cannot call either RPC.
-- Snapshot + guarded commit keep coupled stock, receipt and history changes atomic.
create function public.fm_snapshot() returns jsonb language plpgsql stable security definer
set search_path = '' as $$
declare t text; rows_json jsonb; result jsonb;
begin
  select jsonb_build_object('revision',revision) into result from public.fm_revision;
  foreach t in array public.fm_tables() loop
    execute format('select coalesce(jsonb_agg(data order by seq), ''[]''::jsonb) from public.fm_%s',t)
      into rows_json;
    result := jsonb_set(result,array[t],rows_json);
  end loop;
  return result;
end $$;

create function public.fm_commit(p_actor uuid, p_revision bigint, p_state jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  t text; item jsonb; old_row jsonb; existing bigint; who text:=p_actor::text;
  actor_role text; is_admin boolean; party boolean; signup boolean; check_row jsonb;
begin
  select revision into existing from public.fm_revision where singleton for update;
  if p_revision is distinct from existing or (p_state->>'revision')::bigint is distinct from existing+1
    then return false; end if;
  select data->>'role' into actor_role from public.fm_profiles
    where id=who and data->>'active'='true';
  signup := not exists(select 1 from public.fm_profiles where id=who);
  is_admin := coalesce(actor_role='admin',false);
  if who is null or (actor_role is null and not signup) then raise exception 'Inactive actor'; end if;
  foreach t in array public.fm_tables() loop
    if jsonb_typeof(p_state->t) is distinct from 'array' then raise exception 'Invalid state'; end if;
    -- Only unshared drafts may replace their crop rows and initial proposal.
    if t in ('terms','crop_items') then
      execute format($del$delete from public.fm_%s r
        where r.owner_id=$1 and r.other_id is null and not exists
        (select 1 from jsonb_array_elements($2) as x where x->>'id'=r.id)$del$,t)
        using who,p_state->t;
    end if;
    for item in select value from jsonb_array_elements(p_state->t) loop
      execute format('select data from public.fm_%s where id=$1',t)
        into old_row using item->>'id';
      if old_row is not distinct from item then continue; end if;
      check_row := coalesce(old_row,item);
      party := coalesce(who in (check_row->>'owner',check_row->>'other'),false);
      if signup then
        if t='profiles' and item->>'id'=who and old_row is null
           and item->>'role' in ('farmer','business','consumer','centre','storage')
           and ((item->>'role'='centre') = (item->>'active'='false')) then null;
        elsif existing=0 and t in ('rates','crops') then null;
        else raise exception 'Invalid registration'; end if;
      elsif t='history' then
        if old_row is not null or item->>'actor' is distinct from who then raise exception 'Immutable history'; end if;
      elsif t in ('inspections','messages') then
        if old_row is not null or not party then raise exception 'Immutable record'; end if;
        if t='inspections' and (actor_role not in ('centre','business') or item->>'staff' is distinct from who
            or not exists(select 1 from public.fm_offers o where o.id=item->>'offer' and o.data->>'buyer'=who))
          then raise exception 'Only receiver can inspect'; end if;
        if t='messages' and item->>'sender' is distinct from who then raise exception 'Wrong sender'; end if;
      elsif t='profiles' then
        if not is_admin or old_row is null or (old_row->>'role') is distinct from (item->>'role')
          then raise exception 'Profile not editable'; end if;
      elsif not is_admin then
        if t in ('rates','crops') then raise exception 'Admin only'; end if;
        if t='lots' then
          if actor_role not in ('centre','business','consumer') then raise exception 'Lot access denied'; end if;
        elsif not party then raise exception 'Participant access required'; end if;
        if t='centres' and (actor_role<>'centre' or old_row is null or
          (old_row-'available'-'updated') is distinct from (item-'available'-'updated'))
          then raise exception 'Centre assignment requires admin'; end if;
        if t='facilities' and (actor_role<>'storage' or item->>'status' is distinct from coalesce(old_row->>'status','Submitted'))
          then raise exception 'Facility approval requires admin'; end if;
        if t='bookings' and old_row is not null and old_row->>'other' is distinct from who and (old_row-'updated') is distinct from (item-'updated')
          then raise exception 'Partner review required'; end if;
        if t='offers' and old_row->>'status' is distinct from 'Paid' and item->>'status'='Paid'
           and item->>'buyer' is distinct from who then raise exception 'Only payer can record payment'; end if;
      end if;
      execute format('insert into public.fm_%s(data) values($1) on conflict (id) do update set data=excluded.data',t)
        using item;
    end loop;
  end loop;
  if not exists(select 1 from public.fm_profiles where id=who) then raise exception 'Unknown profile'; end if;
  update public.fm_revision set revision=existing+1 where singleton;
  return true;
end $$;
revoke all on function public.fm_snapshot(), public.fm_commit(uuid,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.fm_snapshot(), public.fm_commit(uuid,bigint,jsonb) to service_role;
commit;
