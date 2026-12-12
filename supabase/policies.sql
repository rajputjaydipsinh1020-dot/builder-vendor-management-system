-- =====================================================================
-- SECURITY : permissions + Row Level Security (RLS)
-- Run this AFTER schema.sql
--
-- Two layers protect the data:
--   1. GRANT  : which actions (and columns) a logged-in user may use at all
--   2. POLICY : which ROWS those actions can touch
-- =====================================================================

-- ---------- Start from zero ----------
-- Supabase grants broad rights by default, so remove them first.
revoke all on public.profiles, public.houses, public.invoices,
              public.invoice_items, public.payments,
              public.house_purchase_summary, public.vendor_purchase_summary,
              public.recent_transactions
  from anon, authenticated;

-- ---------- Table permissions for logged-in users ----------
grant select on public.profiles, public.houses, public.invoices,
                public.invoice_items, public.payments,
                public.house_purchase_summary, public.vendor_purchase_summary,
                public.recent_transactions
  to authenticated;

-- A user may edit their name, but NOT their role.
grant update (full_name, company_name) on public.profiles to authenticated;

-- A builder may fill in only these columns. owner_id and house_code are
-- set by the database and can never be chosen or changed by a user.
grant insert (name, address, notes) on public.houses to authenticated;
grant update (name, address, notes) on public.houses to authenticated;
grant delete on public.houses to authenticated;

-- invoices, invoice_items, payments: NO insert / update / delete grants.

-- ---------- Row Level Security policies ----------
create policy "read own profile" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "builder reads own houses" on public.houses
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "builder creates own houses" on public.houses
  for insert to authenticated
  with check (owner_id = (select auth.uid())
              and (select public.current_user_role()) = 'builder');

create policy "builder updates own houses" on public.houses
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "builder deletes own houses" on public.houses
  for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "builder or vendor of the invoice can read it" on public.invoices
  for select to authenticated
  using (builder_id = (select auth.uid()) or vendor_id = (select auth.uid()));

-- Items and payments are visible only if their invoice is visible.
create policy "read items of visible invoices" on public.invoice_items
  for select to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id));

create policy "read payments of visible invoices" on public.payments
  for select to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id));

-- ---------- Function permissions ----------
-- Visitors who are not logged in cannot call any of them.
revoke execute on function
  public.handle_new_user(),
  public.set_updated_at(),
  public.current_user_role(),
  public.find_house_by_code(text),
  public.create_invoice(text, jsonb, public.payment_status, numeric),
  public.record_payment(uuid, numeric, text),
  public.review_invoice(uuid, public.invoice_status, text),
  public.dashboard_stats()
from public, anon, authenticated;

grant execute on function
  public.current_user_role(),
  public.find_house_by_code(text),
  public.create_invoice(text, jsonb, public.payment_status, numeric),
  public.record_payment(uuid, numeric, text),
  public.review_invoice(uuid, public.invoice_status, text),
  public.dashboard_stats()
to authenticated;
