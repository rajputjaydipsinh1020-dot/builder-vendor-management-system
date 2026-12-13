-- =====================================================================
-- UPGRADE 003 : role permissions enforced IN THE DATABASE, own profile,
-- monthly dashboard data.
--
-- Run in the Supabase SQL Editor AFTER upgrade-002.sql. Safe to run twice.
--
-- Before this file only the Next.js API checked a role's rights. A logged-in
-- user could still call the Supabase functions directly with their own token
-- (the publishable key is public) and skip that check. Now the database asks
-- has_permission() too, so a role without e.g. "Invoices: create" is refused
-- everywhere.
-- =====================================================================
begin;

-- ---------- 1. has_permission ----------
-- True when the logged-in user's role holds the right on the module.
-- The Super Admin holds every right (my_permissions() cross-joins all of them).
create or replace function public.has_permission(p_module text, p_right text)
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.my_permissions() mp
    where mp.module_name = p_module and mp.right_name = p_right
  );
$$;

-- The Super Admin needs no stored rows: it has every right by definition.
delete from public.role_permissions
where role_id in (select id from public.roles where is_system and kind = 'admin');

-- ---------- 2. Invoices, payments, reviews ----------
-- Triggers, so the check holds whichever function or statement writes the row.
-- auth.uid() is null only for the SQL Editor / seed scripts (superuser), never for an app user.
create or replace function public.check_invoice_rights()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' and not public.has_permission('Invoices', 'create') then
    raise exception 'Unauthorized: your role does not have Invoices: create' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status
     and not public.has_permission('Invoices', 'approve') then
    raise exception 'Unauthorized: your role does not have Invoices: approve' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists invoices_check_rights on public.invoices;
create trigger invoices_check_rights
  before insert or update on public.invoices
  for each row execute function public.check_invoice_rights();

create or replace function public.check_payment_rights()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then return new; end if;
  -- The first payment saved together with a new invoice is part of "Invoices: create"
  -- (the invoice row was made in this same transaction, so its created_at = now()).
  if exists (select 1 from public.invoices where id = new.invoice_id and created_at = now()) then
    return new;
  end if;
  if not public.has_permission('Payments', 'create') then
    raise exception 'Unauthorized: your role does not have Payments: create' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists payments_check_rights on public.payments;
create trigger payments_check_rights
  before insert on public.payments
  for each row execute function public.check_payment_rights();

-- A vendor looks up ONE house by its exact House ID: now also needs "Houses: read".
create or replace function public.find_house_by_code(p_house_code text)
returns table (house_code text, name text, address text, builder_name text)
language plpgsql stable
security definer set search_path = ''
as $$
begin
  if public.current_user_role() is distinct from 'vendor' then
    raise exception 'Only vendors can search for a house';
  end if;
  if not public.has_permission('Houses', 'read') then
    raise exception 'Unauthorized: your role does not have Houses: read' using errcode = '42501';
  end if;

  return query
    select h.house_code, h.name, h.address,
           coalesce(p.company_name, p.full_name)
    from public.houses h
    join public.profiles p on p.id = h.owner_id
    where h.house_code = upper(trim(p_house_code));
end;
$$;

-- ---------- 3. Houses: the row policies ask for the right too ----------
drop policy if exists "builder creates own houses" on public.houses;
create policy "builder creates own houses" on public.houses
  for insert to authenticated
  with check (owner_id = (select auth.uid())
              and (select public.current_user_role()) = 'builder'
              and (select public.has_permission('Houses', 'create')));

drop policy if exists "builder updates own houses" on public.houses;
create policy "builder updates own houses" on public.houses
  for update to authenticated
  using (owner_id = (select auth.uid()) and (select public.has_permission('Houses', 'update')))
  with check (owner_id = (select auth.uid()));

drop policy if exists "builder deletes own houses" on public.houses;
create policy "builder deletes own houses" on public.houses
  for delete to authenticated
  using (owner_id = (select auth.uid()) and (select public.has_permission('Houses', 'delete')));

-- ---------- 4. Own profile (name, company, photo) ----------
-- A photo is "<uuid>.<ext>" (uploaded by the admin) or "<user id>/<uuid>.<ext>" (uploaded by the user).
alter table public.profiles drop constraint if exists profiles_avatar_path_check;
alter table public.profiles add constraint profiles_avatar_path_check
  check (avatar_path is null or avatar_path ~ '^([0-9a-f-]{36}/)?[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$');

-- Never touches role, role_id, status or must_change_password.
create or replace function public.update_my_profile(p_full_name text, p_company_name text, p_avatar_path text)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_avatar text := nullif(trim(coalesce(p_avatar_path, '')), '');
begin
  if auth.uid() is null then raise exception 'Please log in again'; end if;
  if char_length(trim(coalesce(p_full_name, ''))) not between 2 and 100 then
    raise exception 'Full name must be 2 to 100 characters';
  end if;
  if char_length(trim(coalesce(p_company_name, ''))) > 120 then
    raise exception 'Company name must be at most 120 characters';
  end if;
  -- A user may only point to a photo in their own folder (or keep the current one).
  if v_avatar is not null
     and v_avatar <> coalesce((select avatar_path from public.profiles where id = auth.uid()), '')
     and v_avatar not like auth.uid()::text || '/%' then
    raise exception 'Invalid image';
  end if;

  update public.profiles
  set full_name = trim(p_full_name),
      company_name = nullif(trim(coalesce(p_company_name, '')), ''),
      avatar_path = v_avatar
  where id = auth.uid();
end;
$$;

-- ---------- 5. Monthly totals for the dashboard charts ----------
-- security_invoker: Row Level Security applies, so each user sums only rows they may read
-- (builder: own houses, vendor: own invoices, super admin: everything).
drop view if exists public.invoice_monthly_summary;
create view public.invoice_monthly_summary
with (security_invoker = true) as
  select date_trunc('month', created_at)::date as month,
         count(*)                                             as invoices,
         coalesce(sum(total_amount) filter (where status = 'approved'), 0) as approved_amount,
         coalesce(sum(amount_paid)  filter (where status = 'approved'), 0) as paid_amount
  from public.invoices
  where created_at >= date_trunc('month', now()) - interval '5 months'
  group by 1;

-- ---------- 6. Grants ----------
revoke execute on function public.has_permission(text, text), public.update_my_profile(text, text, text),
  public.check_invoice_rights(), public.check_payment_rights()
from public, anon, authenticated;
grant execute on function public.has_permission(text, text), public.update_my_profile(text, text, text)
to authenticated;
revoke all on public.invoice_monthly_summary from anon, authenticated;
grant select on public.invoice_monthly_summary to authenticated;

-- ---------- 7. Every user may upload their own photo (folder = their user id) ----------
do $$
begin
  if to_regclass('storage.buckets') is null then
    return;
  end if;
  execute 'drop policy if exists "user uploads own avatar" on storage.objects';
  execute $p$create policy "user uploads own avatar" on storage.objects for insert to authenticated
             with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
end $$;

commit;

notify pgrst, 'reload schema';
