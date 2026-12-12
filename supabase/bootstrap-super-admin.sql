-- =====================================================================
-- BOOTSTRAP : make ONE existing account the super admin.
-- Run once in the Supabase SQL Editor after upgrade-002.sql.
--
-- 1. Register (or have an account) with the email you want to be admin.
-- 2. Change the email below, then run the script.
-- Use an account that has no houses or invoices (a dedicated admin login).
-- =====================================================================
do $$
declare
  v_email text := lower(trim('CHANGE-ME@example.com'));  -- <-- your email
  v_id    uuid;
begin
  select id into v_id from auth.users where lower(email) = v_email;
  if v_id is null then
    raise exception 'No account with the email %. Register it first.', v_email;
  end if;
  if exists (select 1 from public.houses where owner_id = v_id)
     or exists (select 1 from public.invoices where builder_id = v_id or vendor_id = v_id) then
    raise exception 'That account already has houses or invoices. Use a dedicated admin account.';
  end if;

  update public.profiles
  set role = 'admin',
      role_id = (select id from public.roles where name = 'Super Admin'),
      status = 'active',
      must_change_password = false
  where id = v_id;
  raise notice '% is now the super admin. Log in again.', v_email;
end $$;
