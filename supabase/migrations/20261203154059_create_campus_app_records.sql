create schema if not exists private;

create function private.assign_campus() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.raw_app_meta_data->>'ybmm_admin' = 'true' then return new; end if;
  if coalesce(new.raw_user_meta_data->>'campus', '') not in ('alice', 'london') then
    raise exception 'Select Alice or London';
  end if;
  new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('campus', new.raw_user_meta_data->>'campus');
  return new;
end;
$$;
revoke all on function private.assign_campus() from public;
create trigger assign_ybmm_campus before insert on auth.users
for each row execute function private.assign_campus();

create function private.verified_account() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (
  select 1 from auth.users where id = (select auth.uid())
  and email_confirmed_at is not null and email is not null
) $$;
revoke all on function private.verified_account() from public;
grant usage on schema private to authenticated;
grant execute on function private.verified_account() to authenticated;

create table public.app_records (
  id uuid primary key default gen_random_uuid(),
  campus text not null default (auth.jwt()->'app_metadata'->>'campus')
    check (campus in ('alice', 'london')),
  kind text not null check (kind in ('announcement', 'history', 'document', 'leader', 'program', 'ticket', 'lost_found')),
  owner_id uuid references auth.users(id) on delete cascade default auth.uid(),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 32768),
  created_at timestamptz not null default now(),
  constraint student_record_owner check (kind not in ('ticket', 'lost_found') or owner_id is not null)
);
create index app_records_campus_kind on public.app_records(campus, kind, created_at desc);
create index app_records_owner on public.app_records(owner_id);
alter table public.app_records enable row level security;
revoke all on public.app_records from anon, authenticated;
grant select, delete on public.app_records to authenticated;
grant insert (campus, kind, data), update (data) on public.app_records to authenticated;

create policy "Verified campus account reads permitted records"
on public.app_records for select to authenticated using (
  (select private.verified_account()) and (
    ((select auth.jwt())->'app_metadata'->>'ybmm_admin') = 'true'
    or (
      campus = ((select auth.jwt())->'app_metadata'->>'campus')
      and (kind <> 'ticket' or owner_id = (select auth.uid()))
    )
  )
);
create policy "Verified campus account submits student records"
on public.app_records for insert to authenticated with check (
  (select private.verified_account())
  and campus = ((select auth.jwt())->'app_metadata'->>'campus')
  and owner_id = (select auth.uid())
  and (
    (kind = 'ticket' and data->>'status' = 'new'
      and data->>'type' in ('report', 'suggestion', 'query')
      and data->>'email' = ((select auth.jwt())->>'email')
      and coalesce(length(data->>'subject'),0) between 4 and 120
      and coalesce(length(data->>'description'),0) between 12 and 2000)
    or
    (kind = 'lost_found' and data->>'kind' in ('lost', 'found')
      and coalesce(length(data->>'title'),0) between 2 and 120
      and coalesce(length(data->>'contact'),0) between 3 and 120)
  )
);
create policy "Admin creates campus content"
on public.app_records for insert to authenticated with check (
  (select private.verified_account())
  and ((select auth.jwt())->'app_metadata'->>'ybmm_admin') = 'true'
  and kind not in ('ticket', 'lost_found')
);
create policy "Admin edits content and tickets"
on public.app_records for update to authenticated using (
  (select private.verified_account())
  and ((select auth.jwt())->'app_metadata'->>'ybmm_admin') = 'true'
  and kind <> 'lost_found'
);
create policy "Admin removes content and board posts"
on public.app_records for delete to authenticated using (
  (select private.verified_account())
  and ((select auth.jwt())->'app_metadata'->>'ybmm_admin') = 'true'
  and kind <> 'ticket'
);
alter publication supabase_realtime add table public.app_records;
