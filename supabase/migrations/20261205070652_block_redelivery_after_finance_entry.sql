-- Prevent duplicate Delivered transitions once a finance ledger entry exists.
CREATE OR REPLACE FUNCTION private.guard_order_finance_transitions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_admin boolean := coalesce(public.is_admin(), false);
begin
  if tg_op = 'INSERT' then
    new.status := 'pending';
    return new;
  end if;
  if new.status is not distinct from old.status then
    return new;
  end if;
  if new.status = 'delivered'
     and exists (select 1 from public.commission_entries ce where ce.order_id = new.id) then
    raise exception 'This order already has a finance entry and cannot be delivered again';
  end if;
  if not v_admin then
    if auth.uid() is null
       or auth.uid() is distinct from old.user_id
       or old.status not in ('pending', 'processing')
       or new.status <> 'cancelled' then
      raise exception 'Buyers may only cancel their own pending or processing orders';
    end if;
    return new;
  end if;
  if old.status in ('cancelled', 'returned') then
    raise exception 'Cancelled or returned orders cannot be reopened';
  elsif old.status = 'pending' and new.status not in ('processing', 'cancelled', 'archived') then
    raise exception 'Invalid transition from pending to %', new.status;
  elsif old.status = 'processing' and new.status not in ('shipped', 'cancelled', 'archived') then
    raise exception 'Invalid transition from processing to %', new.status;
  elsif old.status = 'shipped' and new.status <> 'delivered' then
    raise exception 'Shipped orders can only transition to delivered';
  elsif old.status = 'delivered' and new.status <> 'returned' then
    raise exception 'Delivered orders can only transition to returned';
  elsif old.status = 'archived' and new.status is distinct from old.archived_from_status then
    raise exception 'Archived orders can only be restored to their previous status';
  end if;
  return new;
end;
$function$;
