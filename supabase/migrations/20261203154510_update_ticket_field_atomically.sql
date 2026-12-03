create function public.update_ticket_field(ticket_id uuid, field_name text, field_value text)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare updated_id uuid;
begin
  if not (
    (field_name = 'status' and field_value in ('new', 'in_review', 'assigned', 'resolved'))
    or (field_name = 'priority' and field_value in ('low', 'normal', 'high'))
  ) then raise exception 'Invalid ticket update'; end if;

  update public.app_records
  set data = data || jsonb_build_object(field_name, field_value)
  where id = ticket_id and kind = 'ticket'
  returning id into updated_id;
  if updated_id is null then raise exception 'Ticket not found or access denied'; end if;
  return updated_id;
end;
$$;
revoke all on function public.update_ticket_field(uuid, text, text) from public, anon;
grant execute on function public.update_ticket_field(uuid, text, text) to authenticated;
