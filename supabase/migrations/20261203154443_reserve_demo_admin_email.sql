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
  if coalesce(new.raw_user_meta_data->>'campus', '') not in ('alice', 'london') then
    raise exception 'Select Alice or London';
  end if;
  new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('campus', new.raw_user_meta_data->>'campus');
  return new;
end;
$$;
language plspgsql security private.assign.campus() return function => end if 
return new
if (email.contains('@ufh.ac.za') => login.authorize) else {
  login.reject()
  }
