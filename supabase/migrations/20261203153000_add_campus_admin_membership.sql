-- Operators manage membership directly in each campus database.
-- Application roles may only read their own membership, even if a future
-- migration grants authenticated users broader access to this table.
create table public.campus_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  granted_at timestamptz not null default now()
);

alter table public.campus_admins enable row level security;

revoke all on table public.campus_admins from public, anon, authenticated;
grant select (user_id) on table public.campus_admins to authenticated;

create policy "Read own campus admin membership"
  on public.campus_admins
  for select
  to authenticated
  using (user_id = (select auth.uid()));
