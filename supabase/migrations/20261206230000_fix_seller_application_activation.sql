-- Keep approved seller applications in sync with the seller access flags.
-- This migration also repairs profiles for already-approved applications.
create or replace function public.seller_admin_decide_application(
  p_application bigint,
  p_decision text,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_app public.seller_applications%rowtype;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'decision must be approved or rejected' using errcode = '22023';
  end if;

  select * into v_app
  from public.seller_applications
  where id = p_application
  for update;

  if not found then
    raise exception 'application not found' using errcode = 'P0002';
  end if;
  if v_app.status <> 'submitted' then
    raise exception 'application is not awaiting review' using errcode = 'P0001';
  end if;

  update public.seller_applications
  set status = p_decision,
      reviewed_at = now(),
      reviewed_by = auth.uid(),
      review_note = left(nullif(btrim(coalesce(p_note, '')), ''), 500),
      updated_at = now()
  where id = v_app.id;

  if p_decision = 'approved' then
    update public.profiles
    set seller_status = 'approved',
        is_seller = true,
        shop_bio = coalesce(nullif(btrim(v_app.details->>'shop_description'), ''), shop_bio)
    where id = v_app.applicant_id;
  else
    update public.profiles
    set seller_status = 'rejected',
        is_seller = false
    where id = v_app.applicant_id;
  end if;

  return p_decision;
end;
$function$;

update public.profiles p
set is_seller = true,
    shop_bio = coalesce(nullif(btrim(a.details->>'shop_description'), ''), p.shop_bio)
from (
  select distinct on (applicant_id) applicant_id, details
  from public.seller_applications
  where status = 'approved'
  order by applicant_id, reviewed_at desc nulls last, id desc
) a
where p.id = a.applicant_id
  and p.seller_status = 'approved'
  and p.is_seller is distinct from true;
