-- =====================================================================
-- Mini Builder-Vendor Management System : DATABASE SCHEMA
-- Run this FIRST in the Supabase SQL Editor, then run policies.sql
-- =====================================================================

-- ---------- Fixed lists of allowed values ----------
create type public.user_role      as enum ('builder', 'vendor');
create type public.invoice_status as enum ('pending', 'approved', 'rejected');
create type public.payment_status as enum ('unpaid', 'partially_paid', 'paid');

-- ---------- 1. profiles : one row per login account ----------
-- Supabase stores email + hashed password in auth.users.
-- We keep our own extra information (role, name) here.
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  role         public.user_role not null,
  full_name    text not null check (char_length(trim(full_name)) between 2 and 100),
  company_name text check (char_length(company_name) <= 120),
  created_at   timestamptz not null default now()
);

-- ---------- 2. houses : owned by one builder ----------
create table public.houses (
  id         uuid primary key default gen_random_uuid(),
  -- The human friendly "House ID" printed in the QR code, e.g. HSE-3FA9C21B
  house_code text not null unique
             default ('HSE-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  owner_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name       text not null check (char_length(trim(name)) between 2 and 100),
  address    text not null check (char_length(trim(address)) between 5 and 300),
  notes      text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index houses_owner_idx on public.houses (owner_id);

-- ---------- 3. invoices : sent by a vendor to a builder, for one house ----------
create table public.invoices (
  id             uuid primary key default gen_random_uuid(),
  invoice_number bigint generated always as identity unique,
  -- "on delete restrict": a house that has invoices cannot be deleted,
  -- so financial records never disappear by accident.
  house_id       uuid not null references public.houses (id) on delete restrict,
  builder_id     uuid not null references public.profiles (id) on delete restrict,
  vendor_id      uuid not null references public.profiles (id) on delete restrict,
  -- Copies taken when the invoice is created. The invoice keeps showing what
  -- was true then, and nobody needs permission to read another user's profile.
  house_code     text not null,
  house_name     text not null,
  builder_name   text not null,
  vendor_name    text not null,
  total_amount   numeric(18,2) not null check (total_amount > 0),
  amount_paid    numeric(18,2) not null default 0 check (amount_paid >= 0),
  -- "generated" columns are calculated by PostgreSQL and cannot be typed in.
  outstanding_balance numeric(18,2) generated always as (total_amount - amount_paid) stored,
  payment_status public.payment_status generated always as (
    case
      when amount_paid = 0            then 'unpaid'::public.payment_status
      when amount_paid < total_amount then 'partially_paid'::public.payment_status
      else 'paid'::public.payment_status
    end
  ) stored,
  status         public.invoice_status not null default 'pending',
  rejection_remarks text check (char_length(rejection_remarks) <= 500),
  reviewed_at    timestamptz,
  created_at     timestamptz not null default now(),
  check (amount_paid <= total_amount)
);
create index invoices_builder_idx on public.invoices (builder_id, created_at desc);
create index invoices_vendor_idx  on public.invoices (vendor_id, created_at desc);
create index invoices_house_idx   on public.invoices (house_id);

-- ---------- 4. invoice_items : the product lines of an invoice ----------
create table public.invoice_items (
  id           uuid primary key default gen_random_uuid(),
  invoice_id   uuid not null references public.invoices (id) on delete cascade,
  line_number  int  not null,
  product_name text not null check (char_length(trim(product_name)) between 1 and 120),
  quantity     numeric(12,2) not null check (quantity > 0 and quantity <= 1000000),
  unit_price   numeric(12,2) not null check (unit_price > 0 and unit_price <= 10000000),
  total_price  numeric(18,2) generated always as (round(quantity * unit_price, 2)) stored,
  unique (invoice_id, line_number)
);

-- ---------- 5. payments : every amount paid against an invoice ----------
create table public.payments (
  id          uuid primary key default gen_random_uuid(),
  invoice_id  uuid not null references public.invoices (id) on delete cascade,
  amount      numeric(18,2) not null check (amount > 0),
  note        text check (char_length(note) <= 200),
  recorded_by uuid not null references public.profiles (id),
  paid_at     timestamptz not null default now()
);
create index payments_invoice_idx on public.payments (invoice_id);

-- Lock every table immediately. policies.sql then opens only what is needed.
alter table public.profiles      enable row level security;
alter table public.houses        enable row level security;
alter table public.invoices      enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments      enable row level security;

-- =====================================================================
-- TRIGGERS
-- =====================================================================

-- When someone registers, create their profile automatically.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'role', '') not in ('builder', 'vendor') then
    raise exception 'A role of builder or vendor is required';
  end if;

  insert into public.profiles (id, role, full_name, company_name)
  values (
    new.id,
    (new.raw_user_meta_data ->> 'role')::public.user_role,
    trim(new.raw_user_meta_data ->> 'full_name'),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'company_name', '')), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger houses_set_updated_at
  before update on public.houses
  for each row execute function public.set_updated_at();

-- =====================================================================
-- BUSINESS FUNCTIONS (called from the app with supabase.rpc)
--
-- "security definer" means the function runs with the database owner's
-- rights, so it must check WHO is calling (auth.uid()) itself.
-- Users have no direct insert/update rights on invoices or payments, so
-- these functions are the only way to change money data.
-- =====================================================================

create function public.current_user_role()
returns public.user_role
language sql stable
security definer set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- A vendor looks up ONE house by its exact House ID (cannot list all houses).
create function public.find_house_by_code(p_house_code text)
returns table (house_code text, name text, address text, builder_name text)
language plpgsql stable
security definer set search_path = ''
as $$
begin
  if public.current_user_role() is distinct from 'vendor' then
    raise exception 'Only vendors can search for a house';
  end if;

  return query
    select h.house_code, h.name, h.address,
           coalesce(p.company_name, p.full_name)
    from public.houses h
    join public.profiles p on p.id = h.owner_id
    where h.house_code = upper(trim(p_house_code));
end;
$$;

-- Creates the invoice, its items and the first payment in ONE transaction.
-- If any step fails, nothing is saved.
-- p_items example: [{"product_name":"Cement","quantity":10,"unit_price":380}]
create function public.create_invoice(
  p_house_code     text,
  p_items          jsonb,
  p_payment_status public.payment_status,
  p_amount_paid    numeric default 0
)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  v_vendor  public.profiles%rowtype;
  v_house   public.houses%rowtype;
  v_builder public.profiles%rowtype;
  v_item    jsonb;
  v_qty     numeric;
  v_price   numeric;
  v_total   numeric := 0;
  v_paid    numeric := 0;
  v_id      uuid;
begin
  select * into v_vendor from public.profiles where id = auth.uid();
  if not found or v_vendor.role <> 'vendor' then
    raise exception 'Only vendors can create invoices';
  end if;

  select * into v_house from public.houses
  where house_code = upper(trim(p_house_code))
  for share;
  if not found then
    raise exception 'No house found with this House ID';
  end if;
  select * into v_builder from public.profiles where id = v_house.owner_id;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Add at least one product';
  end if;
  if jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'An invoice needs between 1 and 50 products';
  end if;

  -- Validate every line and calculate the total HERE, never trusting the browser.
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if char_length(trim(coalesce(v_item ->> 'product_name', ''))) not between 1 and 120 then
      raise exception 'Every product needs a name (up to 120 characters)';
    end if;
    if jsonb_typeof(v_item -> 'quantity') is distinct from 'number'
       or jsonb_typeof(v_item -> 'unit_price') is distinct from 'number' then
      raise exception 'Quantity and unit price must be numbers';
    end if;
    v_qty   := (v_item ->> 'quantity')::numeric;
    v_price := (v_item ->> 'unit_price')::numeric;
    if v_qty <= 0 or v_qty > 1000000 or v_qty <> round(v_qty, 2) then
      raise exception 'Quantity must be above 0, at most 1000000, with up to 2 decimals';
    end if;
    if v_price <= 0 or v_price > 10000000 or v_price <> round(v_price, 2) then
      raise exception 'Unit price must be above 0, at most 10000000, with up to 2 decimals';
    end if;
    v_total := v_total + round(v_qty * v_price, 2);
  end loop;

  if v_total <= 0 then
    raise exception 'Invoice total must be above 0';
  end if;

  if p_payment_status = 'paid' then
    v_paid := v_total;
  elsif p_payment_status = 'unpaid' then
    v_paid := 0;
  elsif p_payment_status = 'partially_paid' then
    if p_amount_paid is null or p_amount_paid <= 0 or p_amount_paid >= v_total
       or p_amount_paid <> round(p_amount_paid, 2) then
      raise exception 'A part payment must be above 0 and below the invoice total';
    end if;
    v_paid := p_amount_paid;
  else
    raise exception 'Choose a payment status';
  end if;

  insert into public.invoices (
    house_id, builder_id, vendor_id, house_code, house_name,
    builder_name, vendor_name, total_amount, amount_paid
  ) values (
    v_house.id, v_house.owner_id, v_vendor.id, v_house.house_code, v_house.name,
    coalesce(v_builder.company_name, v_builder.full_name),
    coalesce(v_vendor.company_name, v_vendor.full_name),
    v_total, v_paid
  ) returning id into v_id;

  insert into public.invoice_items (invoice_id, line_number, product_name, quantity, unit_price)
  select v_id, t.n, trim(t.item ->> 'product_name'),
         (t.item ->> 'quantity')::numeric, (t.item ->> 'unit_price')::numeric
  from jsonb_array_elements(p_items) with ordinality as t(item, n);

  if v_paid > 0 then
    insert into public.payments (invoice_id, amount, note, recorded_by)
    values (v_id, v_paid, 'Recorded with invoice', v_vendor.id);
  end if;

  return v_id;
end;
$$;

-- Vendor records a further payment on their own invoice.
create function public.record_payment(p_invoice_id uuid, p_amount numeric, p_note text default null)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_inv public.invoices%rowtype;
begin
  -- "for update" locks the row so two payments cannot overlap.
  select * into v_inv from public.invoices
  where id = p_invoice_id and vendor_id = auth.uid()
  for update;
  if not found then
    raise exception 'Invoice not found';
  end if;
  if v_inv.status = 'rejected' then
    raise exception 'Payments cannot be added to a rejected invoice';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount, 2) then
    raise exception 'Payment must be above 0, with up to 2 decimals';
  end if;
  if p_amount > v_inv.outstanding_balance then
    raise exception 'Payment is more than the outstanding balance';
  end if;

  insert into public.payments (invoice_id, amount, note, recorded_by)
  values (v_inv.id, p_amount, nullif(trim(coalesce(p_note, '')), ''), auth.uid());

  update public.invoices set amount_paid = amount_paid + p_amount where id = v_inv.id;
end;
$$;

-- Builder approves or rejects a PENDING invoice. A decision is final.
create function public.review_invoice(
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
  -- The vendor must be told why: a rejection needs a reason (REQ-APPR-07).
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

-- Dashboard numbers, calculated live from the tables.
-- "security invoker" means Row Level Security applies, so every user only
-- adds up their own rows. Money totals count APPROVED invoices only;
-- pending ones are shown separately and rejected ones are only counted.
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

-- Approved purchases grouped by house ("purchase summary").
create view public.house_purchase_summary
with (security_invoker = true) as
  select house_id, house_code, builder_id,
         count(*)                 as approved_invoices,
         sum(total_amount)        as total_purchases,
         sum(amount_paid)         as total_paid,
         sum(outstanding_balance) as outstanding
  from public.invoices
  where status = 'approved'
  group by house_id, house_code, builder_id;

-- Approved purchases grouped by vendor, for each builder ("purchases by vendor").
-- The vendor name is copied onto each invoice; show the newest copy.
create view public.vendor_purchase_summary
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

-- Newest invoices and payments in one list ("recent transactions").
create view public.recent_transactions
with (security_invoker = true) as
  select i.id, i.id as invoice_id, i.invoice_number, 'invoice'::text as kind,
         i.total_amount as amount, i.house_name, i.vendor_name, i.builder_name,
         i.status, i.created_at as happened_at
  from public.invoices i
  union all
  select p.id, i.id, i.invoice_number, 'payment'::text,
         p.amount, i.house_name, i.vendor_name, i.builder_name,
         i.status, p.paid_at
  from public.payments p
  join public.invoices i on i.id = p.invoice_id;
