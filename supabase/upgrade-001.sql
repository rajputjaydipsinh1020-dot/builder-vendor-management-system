-- =====================================================================
-- UPGRADE 001 : run ONCE in the Supabase SQL Editor on a database that
-- already has the OLD schema.sql + policies.sql.
-- A brand-new database does not need this: schema.sql and policies.sql
-- already contain these changes.
--
-- What it changes:
--   1. review_invoice   : rejecting now needs a reason (5-500 characters)
--   2. dashboard_stats  : adds pending_amount and rejected_invoices
--   3. vendor_purchase_summary : new view, approved purchases per vendor
-- Safe to run more than once.
-- =====================================================================

begin;

-- 1. Rejection reason required ------------------------------------------
create or replace function public.review_invoice(
  p_invoice_id uuid,
  p_decision   public.invoice_status,
  p_remarks    text default null
)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_status public.invoice_status;
begin
  if p_decision is null or p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;
  if p_decision = 'rejected'
     and char_length(trim(coalesce(p_remarks, ''))) not between 5 and 500 then
    raise exception 'Give a rejection reason of 5 to 500 characters';
  end if;

  select status into v_status from public.invoices
  where id = p_invoice_id and builder_id = auth.uid()
  for update;
  if not found then
    raise exception 'Invoice not found';
  end if;
  if v_status <> 'pending' then
    raise exception 'This invoice has already been reviewed';
  end if;

  update public.invoices
  set status = p_decision,
      rejection_remarks = case when p_decision = 'rejected'
                               then nullif(trim(coalesce(p_remarks, '')), '') end,
      reviewed_at = now()
  where id = p_invoice_id;
end;
$$;

-- 2. Dashboard numbers (the result columns change, so drop and re-create) --
drop function if exists public.dashboard_stats();

create function public.dashboard_stats()
returns table (
  total_houses      bigint,
  total_invoices    bigint,
  pending_invoices  bigint,
  total_purchases   numeric,
  total_paid        numeric,
  outstanding       numeric,
  pending_amount    numeric,
  rejected_invoices bigint
)
language sql stable
security invoker set search_path = ''
as $$
  select
    (select count(*) from public.houses),
    count(*),
    count(*) filter (where status = 'pending'),
    coalesce(sum(total_amount)        filter (where status = 'approved'), 0),
    coalesce(sum(amount_paid)         filter (where status = 'approved'), 0),
    coalesce(sum(outstanding_balance) filter (where status = 'approved'), 0),
    coalesce(sum(total_amount)        filter (where status = 'pending'), 0),
    count(*) filter (where status = 'rejected')
  from public.invoices;
$$;

revoke execute on function public.dashboard_stats() from public, anon, authenticated;
grant execute on function public.dashboard_stats() to authenticated;

-- 3. Purchases per vendor ---------------------------------------------------
create or replace view public.vendor_purchase_summary
with (security_invoker = true) as
  select vendor_id, builder_id,
         (array_agg(vendor_name order by created_at desc))[1] as vendor_name,
         count(*)                 as approved_invoices,
         sum(total_amount)        as total_purchases,
         sum(amount_paid)         as total_paid,
         sum(outstanding_balance) as outstanding
  from public.invoices
  where status = 'approved'
  group by vendor_id, builder_id;

revoke all on public.vendor_purchase_summary from anon, authenticated;
grant select on public.vendor_purchase_summary to authenticated;

commit;

-- Tell the Supabase API about the new view and function right away.
notify pgrst, 'reload schema';
