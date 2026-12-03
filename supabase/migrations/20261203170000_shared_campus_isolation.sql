-- A request header selects a campus. It does not grant ownership or membership.
create table public.campuses (
  id text primary key,
  name text not null unique
);
revoke all on public.campuses from anon, authenticated;
alter table public.campuses enable row level security;
insert into public.campuses values ('alice', 'Alice'), ('london', 'London');

create function public.request_campus()
returns text language sql stable security invoker set search_path = '' as $$
  select case h.campus when 'alice' then 'alice' when 'london' then 'london' end
  from (select nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-ybmm-campus' as campus) h;
$$;
revoke all on function public.request_campus() from public;
grant execute on function public.request_campus() to anon, authenticated;

create table public.campus_students (
  user_id uuid primary key references auth.users(id) on delete cascade,
  campus_id text not null references public.campuses,
  joined_at timestamptz not null default now()
);
alter table public.campus_students enable row level security;
revoke all on public.campus_students from anon, authenticated;
grant select (user_id, campus_id) on public.campus_students to authenticated;
create policy "Students read their campus" on public.campus_students
  for select to authenticated using (user_id = (select auth.uid()));

create function public.student_campus()
returns text language sql stable security invoker set search_path = '' as $$
  select campus_id from public.campus_students where user_id = (select auth.uid());
$$;
revoke all on function public.student_campus() from public;
grant execute on function public.student_campus() to authenticated;

create function public.join_student_campus()
returns text language plpgsql security definer set search_path = '' as $$
declare
  student uuid := auth.uid();
  campus text := public.request_campus();
  assigned text;
begin
  if campus is null then raise exception 'Campus context required'; end if;
  if not exists (select 1 from auth.users where id = student
    and email_confirmed_at is not null and not is_anonymous) then
    raise exception 'Verified email required';
  end if;
  insert into public.campus_students(user_id, campus_id) values (student, campus)
    on conflict (user_id) do nothing;
  select campus_id into assigned from public.campus_students where user_id = student;
  return assigned;
end;
$$;
revoke all on function public.join_student_campus() from public;
grant execute on function public.join_student_campus() to authenticated;

-- Existing records are retained unassigned. Operators can assign them after review.
alter table public.campus_admins add column campus_id text references public.campuses;
alter table public.campus_admins drop constraint campus_admins_pkey;
create unique index campus_admins_membership_idx on public.campus_admins(campus_id, user_id) nulls not distinct;
alter table public.tickets add column campus_id text references public.campuses;
alter table public.campus_content add column campus_id text references public.campuses;
alter table public.campus_lost_found add column campus_id text references public.campuses;
alter table public.campus_audit add column campus_id text references public.campuses;

revoke select (user_id) on public.campus_admins from authenticated;
grant select (user_id, campus_id) on public.campus_admins to authenticated;
alter policy "Read own campus admin membership" on public.campus_admins
  using (user_id = (select auth.uid()) and campus_id = (select public.request_campus()));

create or replace function public.is_campus_admin()
returns boolean language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.campus_admins
    where user_id = (select auth.uid()) and campus_id = (select public.request_campus()));
$$;

alter policy "Read own tickets or administer campus tickets" on public.tickets
  using (campus_id = (select public.request_campus())
    and ((owner_id = (select auth.uid()) and campus_id = (select public.student_campus()))
      or (select public.is_campus_admin())));
alter policy "Admins update ticket status" on public.tickets
  using (campus_id = (select public.request_campus()) and (select public.is_campus_admin()))
  with check (campus_id = (select public.request_campus()) and (select public.is_campus_admin()));
alter policy "Read published content" on public.campus_content
  using (campus_id = (select public.request_campus()));
alter policy "Admins remove content" on public.campus_content
  using (campus_id = (select public.request_campus()) and (select public.is_campus_admin()));
alter policy "Read active posts" on public.campus_lost_found
  using (removed_at is null and campus_id = (select public.request_campus()));
alter policy "Admins read audit" on public.campus_audit
  using (campus_id = (select public.request_campus()) and (select public.is_campus_admin()));

create index tickets_campus_created_idx on public.tickets (campus_id, created_at desc);
create index tickets_campus_owner_created_idx on public.tickets (campus_id, owner_id, created_at desc);
create index campus_content_page_idx on public.campus_content (campus_id, page, created_at desc);
create index campus_lost_found_campus_active_idx on public.campus_lost_found (campus_id, created_at desc)
  where removed_at is null;
create index campus_lost_found_owner_idx on public.campus_lost_found (campus_id, owner_id, created_at desc);
create index campus_audit_campus_idx on public.campus_audit (campus_id, created_at desc);

create or replace function public.record_ticket_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.campus_audit(actor, action, target, previous_status, new_status, campus_id)
    values (auth.uid(), 'ticket_status', new.id, old.status, new.status, new.campus_id);
  return new;
end;
$$;

create or replace function public.submit_campus_ticket(p_id uuid, p_type text, p_subject text, p_description text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  owner uuid := auth.uid();
  campus text := public.request_campus();
  address text;
  reference text;
begin
  if campus is null then raise exception 'Campus context required'; end if;
  select email into address from auth.users where id = owner and email_confirmed_at is not null
    and not is_anonymous;
  if address is null then raise exception 'Verified email required'; end if;
  if public.student_campus() is distinct from campus then raise exception 'Student account belongs to a different campus or has not joined'; end if;
  if p_id is null or p_type is null or p_type not in ('report', 'suggestion', 'query')
    or p_subject is null or length(trim(p_subject)) not between 4 and 120
    or p_description is null or length(trim(p_description)) not between 12 and 2000 then
    raise exception 'Check the ticket fields';
  end if;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 13));
  select reference_number into reference from public.tickets where id = p_id and owner_id = owner and campus_id = campus;
  if found then return reference; end if;
  if (select count(*) from public.tickets where campus_id = campus and owner_id = owner and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Ticket limit reached. Try again later.';
  end if;
  insert into public.tickets(id, campus_id, owner_id, student_email, type, category, subject, description)
    values (p_id, campus, owner, address, p_type, 'general', trim(p_subject), trim(p_description))
    returning reference_number into reference;
  return reference;
end;
$$;

create or replace function public.read_campus_pdf(p_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select encode(d.pdf, 'base64') from public.campus_documents d
  join public.campus_content c on c.id = d.content_id
  where d.content_id = p_id and c.campus_id = (select public.request_campus());
$$;

create or replace function public.save_campus_content(
  p_id uuid, p_page text, p_title text, p_body text, p_role text,
  p_area text, p_contact text, p_starts_at timestamptz, p_pdf text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  content_id uuid;
  campus text := public.request_campus();
  file_bytes bytea;
begin
  if campus is null then raise exception 'Campus context required'; end if;
  if not public.is_campus_admin() then raise exception 'Campus admin access required'; end if;
  if p_id is null then
    insert into public.campus_content(campus_id, page, title, body, role, area, contact, starts_at)
      values (campus, p_page, trim(p_title), p_body, trim(p_role), trim(p_area), trim(p_contact), p_starts_at)
      returning id into content_id;
  else
    update public.campus_content set title = trim(p_title), body = p_body, role = trim(p_role),
      area = trim(p_area), contact = trim(p_contact), starts_at = p_starts_at
      where id = p_id and page = p_page and campus_id = campus returning id into content_id;
    if not found then raise exception 'This entry no longer exists'; end if;
  end if;
  if p_page = 'documents' then
    if p_pdf is null then
      if p_id is null then raise exception 'Choose a PDF'; end if;
    else
      if length(p_pdf) > 4194304 then raise exception 'PDF must be 3 MiB or smaller'; end if;
      file_bytes := decode(p_pdf, 'base64');
      if substring(file_bytes from 1 for 5) <> convert_to('%PDF-', 'UTF8') then
        raise exception 'Choose a valid PDF';
      end if;
      insert into public.campus_documents values (content_id, file_bytes)
        on conflict on constraint campus_documents_pkey do update set pdf = excluded.pdf;
    end if;
  end if;
  return content_id;
end;
$$;

create or replace function public.post_campus_item(p_kind text, p_title text, p_body text, p_contact text)
returns void language plpgsql security definer set search_path = '' as $$
declare owner uuid := auth.uid();
  campus text := public.request_campus();
begin
  if campus is null then raise exception 'Campus context required'; end if;
  if not exists (select 1 from auth.users where id = owner and email_confirmed_at is not null and not is_anonymous)
    then raise exception 'Verified email required'; end if;
  if public.student_campus() is distinct from campus then raise exception 'Student account belongs to a different campus or has not joined'; end if;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 14));
  if (select count(*) from public.campus_lost_found where campus_id = campus and owner_id = owner and created_at > now() - interval '1 hour') >= 5
    then raise exception 'Posting limit reached. Try again later.'; end if;
  insert into public.campus_lost_found(campus_id, owner_id, kind, title, body, contact)
    values (campus, owner, p_kind, trim(p_title), trim(p_body), trim(p_contact));
end;
$$;

create or replace function public.own_campus_items() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.campus_lost_found where owner_id = (select auth.uid()) and removed_at is null
    and campus_id = (select public.request_campus())
    and campus_id = (select public.student_campus());
$$;

create or replace function public.remove_campus_item(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  admin boolean := public.is_campus_admin();
  campus text := public.request_campus();
begin
  if campus is null then raise exception 'Campus context required'; end if;
  update public.campus_lost_found set removed_at = now()
    where id = p_id and campus_id = campus and removed_at is null and ((owner_id = auth.uid() and campus_id = public.student_campus()) or admin);
  if found and admin then
    insert into public.campus_audit(actor, action, target, campus_id) values (auth.uid(), 'lost_found_remove', p_id, campus);
  end if;
end;
$$;

-- Public subscribers receive an invalidation only, never row data or contact details.
alter publication supabase_realtime drop table public.campus_content;
create function public.signal_campus_board_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  campus text := coalesce(new.campus_id, old.campus_id);
begin
  if campus is not null then
    perform realtime.send('{}'::jsonb, tg_table_name, 'ybmm:public:' || campus, false);
  end if;
  return null;
end;
$$;
revoke all on function public.signal_campus_board_change() from public;
create trigger signal_campus_content after insert or update or delete on public.campus_content
  for each row execute function public.signal_campus_board_change();
create trigger signal_campus_lost_found after insert or update or delete on public.campus_lost_found
  for each row execute function public.signal_campus_board_change();
