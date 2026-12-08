-- Google users finish campus enrollment only after authenticated email verification.
create or replace function private.assign_campus() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if lower(new.email) = 'admin@ybmm.demo' then
    if new.email_confirmed_at is null
       and coalesce(new.raw_app_meta_data->>'ybmm_admin', '') <> 'true' then
      raise exception 'Reserved account';
    end if;
    return new;
  end if;
  if new.raw_app_meta_data->>'provider' = 'google' then
    -- Provider metadata is assigned by Auth, not by the browser.
    -- Never accept a campus from OAuth profile/user metadata.
    new.raw_app_meta_data := new.raw_app_meta_data - 'campus';
    return new;
  end if;
  if coalesce(new.raw_user_meta_data->>'campus', '') not in ('alice', 'london') then
    raise exception 'Select Alice or London';
  end if;
  new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('campus', new.raw_user_meta_data->>'campus');
  return new;
end;
$$;

create function private.complete_google_campus(selected_campus text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  assigned_campus text;
begin
  if current_user_id is null or selected_campus is null or selected_campus not in ('alice', 'london') then
    raise exception 'Invalid campus enrollment' using errcode = '22023';
  end if;

  -- Lock the user's own verified account to prevent concurrent campus changes.
  select u.raw_app_meta_data->>'campus' into assigned_campus
  from auth.users u
  where u.id = current_user_id
    and u.email is not null and u.email_confirmed_at is not null
    and lower(u.email) <> 'admin@ybmm.demo'
    and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google')
  for update;

  if not found then
    raise exception 'Verified Google account required' using errcode = '42501';
  end if;
  if assigned_campus = selected_campus then return assigned_campus; end if;
  if assigned_campus is not null then
    raise exception 'Campus is already assigned' using errcode = '42501';
  end if;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('campus', selected_campus)
  where id = current_user_id;
  return selected_campus;
end;
$$;

revoke all on function private.complete_google_campus(text) from public, anon, authenticated;
grant execute on function private.complete_google_campus(text) to authenticated;

create function public.complete_google_campus(selected_campus text) returns text
language sql security invoker set search_path = ''
as $$ select private.complete_google_campus(selected_campus) $$;
revoke all on function public.complete_google_campus(text) from public, anon, authenticated;
grant execute on function public.complete_google_campus(text) to authenticated;
