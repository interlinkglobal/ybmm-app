-- Apply this same migration independently in each campus project.
create function public.is_campus_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$
  select exists (
    select 1 from public.campus_admins where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_campus_admin() from public;
grant execute on function public.is_campus_admin() to authenticated;

drop policy if exists "Anyone can view non-identifying tickets" on public.tickets;
drop policy if exists "Anyone can submit valid tickets" on public.tickets;
revoke all on public.tickets from anon, authenticated;
alter table public.tickets add column owner_id uuid references auth.users(id) on delete set null;
alter table public.tickets add column student_email text;
alter table public.tickets drop constraint tickets_type_check;
alter table public.tickets add constraint tickets_type_check check (type in ('report', 'suggestion', 'query'));
create index tickets_owner_idx on public.tickets (owner_id, created_at desc);
grant select on public.tickets to authenticated;
grant update (status) on public.tickets to authenticated;
create policy "Read own tickets or administer campus tickets" on public.tickets
  for select to authenticated using (owner_id = (select auth.uid()) or (select public.is_campus_admin()));
create policy "Admins update ticket status" on public.tickets
  for update to authenticated using ((select public.is_campus_admin()))
  with check ((select public.is_campus_admin()));

create table public.campus_audit (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  target uuid not null,
  previous_status text,
  new_status text,
  created_at timestamptz not null default now()
);
alter table public.campus_audit enable row level security;
revoke all on public.campus_audit from anon, authenticated;
grant select on public.campus_audit to authenticated;
create policy "Admins read audit" on public.campus_audit for select to authenticated
  using ((select public.is_campus_admin()));

create function public.record_ticket_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.campus_audit(actor, action, target, previous_status, new_status)
    values (auth.uid(), 'ticket_status', new.id, old.status, new.status);
  return new;
end;
$$;
revoke all on function public.record_ticket_status() from public;
create trigger record_ticket_status after update of status on public.tickets
  for each row when (old.status is distinct from new.status) execute function public.record_ticket_status();

create function public.submit_campus_ticket(p_id uuid, p_type text, p_subject text, p_description text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  owner uuid := auth.uid();
  address text;
  reference text;
begin
  select email into address from auth.users where id = owner and email_confirmed_at is not null
    and not is_anonymous;
  if address is null then raise exception 'Verified email required'; end if;
  if p_id is null or p_type is null or p_type not in ('report', 'suggestion', 'query')
    or p_subject is null or length(trim(p_subject)) not between 4 and 120
    or p_description is null or length(trim(p_description)) not between 12 and 2000 then
    raise exception 'Check the ticket fields';
  end if;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 13));
  select reference_number into reference from public.tickets where id = p_id and owner_id = owner;
  if found then return reference; end if;
  if (select count(*) from public.tickets where owner_id = owner and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Ticket limit reached. Try again later.';
  end if;
  insert into public.tickets(id, owner_id, student_email, type, category, subject, description)
    values (p_id, owner, address, p_type, 'general', trim(p_subject), trim(p_description))
    returning reference_number into reference;
  return reference;
end;
$$;
revoke all on function public.submit_campus_ticket(uuid, text, text, text) from public;
grant execute on function public.submit_campus_ticket(uuid, text, text, text) to authenticated;

-- Legacy rows are retained for operators. Anonymous access to the retired surfaces ends here.
revoke all on public.lost_found_items, public.announcements, public.events, public.src_members, public.buildings
  from anon, authenticated;

create table public.campus_content (
  id uuid primary key default gen_random_uuid(),
  page text not null check (page in ('home', 'history', 'documents', 'leadership', 'programs')),
  title text not null check (length(trim(title)) between 1 and 160),
  body text not null default '' check (length(body) <= 12000),
  role text not null default '' check (length(role) <= 120),
  area text not null default '' check (length(area) <= 120),
  contact text not null default '' check (length(contact) <= 160),
  starts_at timestamptz,
  created_at timestamptz not null default now(),
  check (page <> 'leadership' or (trim(role) <> '' and trim(area) <> '' and trim(contact) <> '')),
  check (page not in ('home', 'history') or trim(body) <> '')
);
alter table public.campus_content enable row level security;
revoke all on public.campus_content from anon, authenticated;
grant select on public.campus_content to anon, authenticated;
grant delete on public.campus_content to authenticated;
create policy "Read published content" on public.campus_content for select to anon, authenticated using (true);
create policy "Admins remove content" on public.campus_content for delete to authenticated
  using ((select public.is_campus_admin()));

create table public.campus_documents (
  content_id uuid primary key references public.campus_content(id) on delete cascade,
  pdf bytea not null check (octet_length(pdf) between 5 and 3145728)
);
alter table public.campus_documents enable row level security;
revoke all on public.campus_documents from anon, authenticated;

create function public.read_campus_pdf(p_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select encode(pdf, 'base64') from public.campus_documents
  where content_id = p_id;
$$;
revoke all on function public.read_campus_pdf(uuid) from public;
grant execute on function public.read_campus_pdf(uuid) to anon, authenticated;

create function public.save_campus_content(
  p_id uuid, p_page text, p_title text, p_body text, p_role text,
  p_area text, p_contact text, p_starts_at timestamptz, p_pdf text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  content_id uuid;
  file_bytes bytea;
begin
  if not public.is_campus_admin() then raise exception 'Campus admin access required'; end if;
  if p_id is null then
    insert into public.campus_content(page, title, body, role, area, contact, starts_at)
      values (p_page, trim(p_title), p_body, trim(p_role), trim(p_area), trim(p_contact), p_starts_at)
      returning id into content_id;
  else
    update public.campus_content set title = trim(p_title), body = p_body, role = trim(p_role),
      area = trim(p_area), contact = trim(p_contact), starts_at = p_starts_at
      where id = p_id and page = p_page returning id into content_id;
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
revoke all on function public.save_campus_content(uuid,text,text,text,text,text,text,timestamptz,text) from public;
grant execute on function public.save_campus_content(uuid,text,text,text,text,text,text,timestamptz,text) to authenticated;

create table public.campus_lost_found (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid default auth.uid() references auth.users(id) on delete set null,
  kind text not null check (kind in ('lost','found')),
  title text not null check (length(trim(title)) between 1 and 120),
  body text not null check (length(trim(body)) between 1 and 1000),
  contact text not null check (length(trim(contact)) between 3 and 120),
  removed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.campus_lost_found enable row level security;
revoke all on public.campus_lost_found from anon, authenticated;
grant select (id,kind,title,body,contact,created_at) on public.campus_lost_found to anon, authenticated;
create policy "Read active posts" on public.campus_lost_found for select to anon, authenticated
  using (removed_at is null);

create function public.post_campus_item(p_kind text, p_title text, p_body text, p_contact text)
returns void language plpgsql security definer set search_path = '' as $$
declare owner uuid := auth.uid();
begin
  if not exists (select 1 from auth.users where id = owner and email_confirmed_at is not null and not is_anonymous)
    then raise exception 'Verified email required'; end if;
  perform pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 14));
  if (select count(*) from public.campus_lost_found where owner_id = owner and created_at > now() - interval '1 hour') >= 5
    then raise exception 'Posting limit reached. Try again later.'; end if;
  insert into public.campus_lost_found(owner_id, kind, title, body, contact)
    values (owner, p_kind, trim(p_title), trim(p_body), trim(p_contact));
end;
$$;
revoke all on function public.post_campus_item(text,text,text,text) from public;
grant execute on function public.post_campus_item(text,text,text,text) to authenticated;

create function public.own_campus_items() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.campus_lost_found where owner_id = auth.uid() and removed_at is null;
$$;
revoke all on function public.own_campus_items() from public;
grant execute on function public.own_campus_items() to authenticated;

create function public.remove_campus_item(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare admin boolean := public.is_campus_admin();
begin
  update public.campus_lost_found set removed_at = now()
    where id = p_id and removed_at is null and (owner_id = auth.uid() or admin);
  if found and admin then
    insert into public.campus_audit(actor, action, target) values (auth.uid(), 'lost_found_remove', p_id);
  end if;
end;
$$;
revoke all on function public.remove_campus_item(uuid) from public;
grant execute on function public.remove_campus_item(uuid) to authenticated;

alter publication supabase_realtime add table public.campus_content;
