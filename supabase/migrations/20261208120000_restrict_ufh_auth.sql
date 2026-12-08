-- Restrict new accounts and protected resources to the exact UFH mail domain.
create function private.is_ufh_email(address text) returns boolean
language sql immutable set search_path = ''
as $$ select lower(coalesce(address, '')) ~ '^[^@[:space:]]+@ufh[.]ac[.]za$' $$;
revoke all on function private.is_ufh_email(text) from public, anon, authenticated;

-- An individually approved, existing administrator can retain their original email.
-- The exemption is protected app metadata, never client/user metadata.
create function private.email_allowed(address text, metadata jsonb) returns boolean
language sql immutable set search_path = ''
as $$
  select private.is_ufh_email(address)
     or coalesce(metadata->'ybmm_admin' = 'true'::jsonb
                 and metadata->'ybmm_domain_exempt' = 'true'::jsonb, false)
$$;
revoke all on function private.email_allowed(text, jsonb) from public, anon, authenticated;

create or replace function private.assign_campus() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_ufh_email(new.email) then
    raise exception 'Only @ufh.ac.za email addresses may register' using errcode = '42501';
  end if;
  if coalesce(new.raw_app_meta_data->>'provider', 'email') <> 'email' then
    raise exception 'Only email authentication is supported' using errcode = '42501';
  end if;
  if coalesce(new.raw_user_meta_data->>'campus', '') not in ('alice', 'london') then
    raise exception 'Select Alice or London';
  end if;
  new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('campus', new.raw_user_meta_data->>'campus');
  return new;
end;
$$;

create function private.enforce_ufh_email_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is distinct from old.email and not private.is_ufh_email(new.email) then
    raise exception 'Only @ufh.ac.za email addresses may be used' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_ufh_email_change() from public, anon, authenticated;
create trigger enforce_ufh_email_change before update of email on auth.users
for each row execute function private.enforce_ufh_email_change();

-- Existing policies for app_records and announcement images call this function.
-- Consult the actual current Auth record so stale JWTs cannot bypass the domain ban.
-- Reject OAuth-authenticated sessions while the hosted provider switch is being disabled.
create or replace function private.verified_account() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid())
      and u.email is not null and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until <= now())
      and private.email_allowed(u.email, u.raw_app_meta_data)
      and not (coalesce((select auth.jwt())->'amr', '[]'::jsonb) @> '[{"method":"oauth"}]'::jsonb)
  )
$$;

create function public.ybmm_authorized_session() returns boolean
language sql stable security invoker set search_path = ''
as $$ select private.verified_account() $$;
revoke all on function public.ybmm_authorized_session() from public, anon, authenticated;
grant execute on function public.ybmm_authorized_session() to authenticated;

-- Google onboarding is no longer available.
revoke execute on function public.complete_google_campus(text) from public, anon, authenticated;
revoke execute on function private.complete_google_campus(text) from public, anon, authenticated;

-- A reversible Auth ban rejects future sign-ins for existing out-of-policy accounts.
-- Keep every user and all associated submissions; already-issued tokens are denied by RLS.
update auth.users
set banned_until = greatest(coalesce(banned_until, '-infinity'::timestamptz), now() + interval '100 years')
where not private.email_allowed(email, raw_app_meta_data);
