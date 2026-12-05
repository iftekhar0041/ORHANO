-- Prevent duplicate outstanding seller payout requests.
CREATE OR REPLACE FUNCTION public.seller_request_payout()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_status text;
  v_min numeric(12,2);
  v_balance numeric(12,2);
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'Sign in to request payout';
  end if;
  select seller_status into v_status
  from public.profiles where id = v_uid for update;
  if not found or v_status <> 'approved' then
    raise exception 'Only approved sellers can request payouts';
  end if;
  if exists (
    select 1 from public.seller_payouts
    where seller_id = v_uid and status in ('pending', 'processing')
  ) then
    raise exception 'You already have a payout request awaiting completion';
  end if;
  select coalesce(
    (select value::numeric from public.platform_settings where key = 'min_payout_amount'),
    500
  ) into v_min;
  if v_min <= 0 then
    raise exception 'Minimum payout setting must be greater than zero';
  end if;
  perform 1 from public.commission_entries
  where seller_id = v_uid and payout_id is null
    and available_at <= now() and status in ('pending', 'available')
  for update;
  select coalesce(sum(seller_net), 0)::numeric(12,2) into v_balance
  from public.commission_entries
  where seller_id = v_uid and payout_id is null
    and available_at <= now() and status in ('pending', 'available');
  if v_balance < v_min then
    raise exception 'Available balance is below minimum BDT % (current BDT %)', v_min, v_balance;
  end if;
  insert into public.seller_payouts(
    seller_id, amount, status, method, requested_at, created_at, updated_at
  ) values (v_uid, v_balance, 'pending', 'bank_transfer', now(), now(), now())
  returning id into v_id;
  update public.commission_entries set payout_id = v_id
  where seller_id = v_uid and payout_id is null
    and available_at <= now() and status in ('pending', 'available');
  insert into public.finance_audit_log(
    event_type, entity_type, entity_id, seller_id, actor_id, details
  ) values (
    'payout_requested', 'seller_payout', v_id, v_uid, v_uid,
    jsonb_build_object('amount', v_balance, 'minimum', v_min)
  );
  return v_id;
end;
$function$;
