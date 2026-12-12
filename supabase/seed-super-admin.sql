-- =====================================================================
-- PREDEFINED SUPER ADMIN (demo / development only)
--   email:    super.adminjr@yopmail.com
--   password: Admin@123
-- Run once in the Supabase SQL Editor after upgrade-002.sql. Safe to run again:
-- it creates the login if missing, otherwise resets its password and
-- makes sure it is an active super admin.
-- A known password in a file is NOT safe for production: change it from
-- Admin > Users > Reset password, or do not run this script there.
-- =====================================================================
do $$
declare
  v_email text := 'super.adminjr@yopmail.com';
  v_pass  text := 'Admin@123';
  v_id    uuid;
  v_role  public.roles%rowtype;
begin
  select * into v_role from public.roles where name = 'Super Admin';
  if not found then raise exception 'Run upgrade-002.sql first'; end if;

  select id into v_id from auth.users where lower(email) = v_email;
  if v_id is null then
    v_id := gen_random_uuid();
    -- handle_new_user() creates the profile (as a vendor); the update below makes it the admin.
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
      extensions.crypt(v_pass, extensions.gen_salt('bf', 10)), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('role', 'vendor', 'full_name', 'Super Admin', 'company_name', '', 'email_verified', true),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id,
            jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
            'email', v_id::text, now(), now(), now());
  else
    if exists (select 1 from public.houses where owner_id = v_id)
       or exists (select 1 from public.invoices where builder_id = v_id or vendor_id = v_id) then
      raise exception '% already has houses or invoices. Use a dedicated admin account.', v_email;
    end if;
    update auth.users set encrypted_password = extensions.crypt(v_pass, extensions.gen_salt('bf', 10)),
           email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now()
    where id = v_id;
  end if;

  update public.profiles
  set role = 'admin', role_id = v_role.id, status = 'active', must_change_password = false
  where id = v_id;
  raise notice 'Super admin ready: % (log in at /login)', v_email;
end $$;
