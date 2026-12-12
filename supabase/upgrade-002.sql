-- =====================================================================
-- UPGRADE 002 : super admin + RBAC (roles, modules, rights, permissions),
-- user management, dashboard widgets, avatar storage.
--
-- Run in the Supabase SQL Editor AFTER schema.sql, policies.sql and
-- upgrade-001.sql (new and existing databases alike). Safe to run twice.
-- Then run bootstrap-super-admin.sql once to make the first super admin.
--
-- No service-role key is needed: the super admin creates users through the
-- security-definer functions below, each of which checks is_admin() first.
-- =====================================================================

-- The new enum value must be COMMITTED before anything can use it.
alter type public.user_role add value if not exists 'admin';
commit;

begin;

-- ---------- 1. RBAC tables ----------
create table if not exists public.roles (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (char_length(trim(name)) between 2 and 50),
  -- kind decides the dashboard and what data the role can reach (builder / vendor / admin).
  kind       public.user_role not null,
  status     text not null default 'active' check (status in ('active', 'inactive')),
  is_system  boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.modules (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (char_length(trim(name)) between 2 and 50),
  status     text not null default 'active' check (status in ('active', 'inactive')),
  is_system  boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.rights (
  id         uuid primary key default gen_random_uuid(),
  -- A predefined list: the admin picks one from a dropdown.
  name       text not null unique
             check (name in ('create', 'read', 'update', 'delete', 'approve', 'export', 'print')),
  url        text not null check (url ~ '^/[A-Za-z0-9/_\-\[\]\.]*$' and char_length(url) <= 120),
  status     text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

-- The matrix: which right on which module a role has.
create table if not exists public.role_permissions (
  role_id   uuid not null references public.roles (id) on delete cascade,
  module_id uuid not null references public.modules (id) on delete cascade,
  right_id  uuid not null references public.rights (id) on delete cascade,
  primary key (role_id, module_id, right_id)
);

-- Which dashboard widgets a role sees. No row = shown (default on).
create table if not exists public.dashboard_widgets (
  role_id    uuid not null references public.roles (id) on delete cascade,
  widget_key text not null check (widget_key ~ '^[a-z_]{2,40}$'),
  enabled    boolean not null default true,
  primary key (role_id, widget_key)
);

alter table public.roles             enable row level security;
alter table public.modules           enable row level security;
alter table public.rights            enable row level security;
alter table public.role_permissions  enable row level security;
alter table public.dashboard_widgets enable row level security;

-- ---------- 2. Seed: system roles, modules, rights, permissions ----------
insert into public.roles (name, kind, is_system) values
  ('Super Admin', 'admin',   true),
  ('Builder',     'builder', true),
  ('Vendor',      'vendor',  true)
on conflict (name) do nothing;

insert into public.modules (name, is_system) values
  ('Dashboard', true), ('Houses', true), ('Invoices', true), ('Payments', true),
  ('Users', true), ('Roles', true), ('Modules', true), ('Rights', true), ('Settings', true)
on conflict (name) do nothing;

insert into public.rights (name, url) values
  ('create', '/new'), ('read', '/'), ('update', '/edit'), ('delete', '/delete'),
  ('approve', '/review'), ('export', '/export'), ('print', '/print')
on conflict (name) do nothing;

-- role -> module -> rights, matching what each role could already do.
insert into public.role_permissions (role_id, module_id, right_id)
select ro.id, m.id, r.id
from (values
  ('Super Admin', 'Dashboard', 'read'),
  ('Super Admin', 'Users',     'create'), ('Super Admin', 'Users',   'read'),
  ('Super Admin', 'Users',     'update'), ('Super Admin', 'Users',   'delete'),
  ('Super Admin', 'Roles',     'create'), ('Super Admin', 'Roles',   'read'),
  ('Super Admin', 'Roles',     'update'), ('Super Admin', 'Roles',   'delete'),
  ('Super Admin', 'Modules',   'create'), ('Super Admin', 'Modules', 'read'),
  ('Super Admin', 'Modules',   'update'), ('Super Admin', 'Modules', 'delete'),
  ('Super Admin', 'Rights',    'create'), ('Super Admin', 'Rights',  'read'),
  ('Super Admin', 'Rights',    'update'), ('Super Admin', 'Rights',  'delete'),
  ('Super Admin', 'Settings',  'read'),   ('Super Admin', 'Settings', 'update'),
  ('Builder', 'Dashboard', 'read'),
  ('Builder', 'Houses',    'create'), ('Builder', 'Houses', 'read'),
  ('Builder', 'Houses',    'update'), ('Builder', 'Houses', 'delete'),
  ('Builder', 'Houses',    'export'), ('Builder', 'Houses', 'print'),
  ('Builder', 'Invoices',  'read'),   ('Builder', 'Invoices', 'approve'),
  ('Builder', 'Payments',  'read'),
  ('Vendor', 'Dashboard', 'read'),
  ('Vendor', 'Houses',    'read'),
  ('Vendor', 'Invoices',  'create'), ('Vendor', 'Invoices', 'read'),
  ('Vendor', 'Payments',  'create'), ('Vendor', 'Payments', 'read')
) as p (role_name, module_name, right_name)
join public.roles   ro on ro.name = p.role_name
join public.modules m  on m.name  = p.module_name
join public.rights  r  on r.name  = p.right_name
on conflict do nothing;

-- ---------- 3. profiles: role link, status, avatar, forced password change ----------
alter table public.profiles add column if not exists role_id uuid references public.roles (id) on delete restrict;
alter table public.profiles add column if not exists status text not null default 'active'
  check (status in ('active', 'inactive'));
alter table public.profiles add column if not exists avatar_path text
  check (avatar_path is null or avatar_path ~ '^[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$');
alter table public.profiles add column if not exists must_change_password boolean not null default false;

update public.profiles p
set role_id = (select ro.id from public.roles ro where ro.is_system and ro.kind = p.role)
where p.role_id is null;
alter table public.profiles alter column role_id set not null;

-- Self-registration still creates builders and vendors only. An admin role can never
-- be requested through sign-up metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  v_role public.user_role;
begin
  if coalesce(new.raw_user_meta_data ->> 'role', '') not in ('builder', 'vendor') then
    raise exception 'A role of builder or vendor is required';
  end if;
  v_role := (new.raw_user_meta_data ->> 'role')::public.user_role;

  insert into public.profiles (id, role, role_id, full_name, company_name)
  values (
    new.id,
    v_role,
    (select id from public.roles where is_system and kind = v_role),
    trim(new.raw_user_meta_data ->> 'full_name'),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'company_name', '')), '')
  );
  return new;
end;
$$;

-- ---------- 4. Helpers ----------
create or replace function public.is_admin()
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'
  );
$$;

-- The caller's active (module, right) pairs; the app builds the menu and guards from this.
create or replace function public.my_permissions()
returns table (module_name text, right_name text)
language sql stable
security definer set search_path = ''
as $$
  -- The Super Admin role is fixed: it always holds EVERY right of EVERY active module
  -- (also modules and rights added later). Nothing in role_permissions can change that.
  select m.name, r.name
  from public.profiles p
  join public.roles ro on ro.id = p.role_id and ro.status = 'active' and ro.is_system and ro.kind = 'admin'
  cross join public.modules m
  cross join public.rights r
  where p.id = auth.uid() and p.status = 'active' and m.status = 'active' and r.status = 'active'
  union
  select m.name, r.name
  from public.profiles p
  join public.roles ro on ro.id = p.role_id and ro.status = 'active' and not (ro.is_system and ro.kind = 'admin')
  join public.role_permissions rp on rp.role_id = ro.id
  join public.modules m on m.id = rp.module_id and m.status = 'active'
  join public.rights r  on r.id = rp.right_id  and r.status = 'active'
  where p.id = auth.uid() and p.status = 'active';
$$;

-- The user cleared the forced password change (after changing the password in Supabase Auth).
create or replace function public.clear_must_change_password()
returns void
language sql
security definer set search_path = ''
as $$
  update public.profiles set must_change_password = false where id = auth.uid();
$$;

-- Same rule as src/lib/validation.ts: 8-15 characters, upper, lower, digit, special.
create or replace function public.is_strong_password(p_password text)
returns boolean
language sql immutable
set search_path = ''
as $$
  select p_password is not null
     and char_length(p_password) between 8 and 15
     and p_password ~ '[A-Z]' and p_password ~ '[a-z]'
     and p_password ~ '[0-9]' and p_password ~ '[^A-Za-z0-9]';
$$;

-- ---------- 5. Roles (with the permission matrix) ----------
-- p_permissions: [{"module_id":"<uuid>","right_id":"<uuid>"}, ...]
create or replace function public.admin_save_role(
  p_id uuid, p_name text, p_kind public.user_role, p_status text, p_permissions jsonb
)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  v_id   uuid := p_id;
  v_role public.roles%rowtype;
begin
  if not public.is_admin() then raise exception 'Only a super admin can manage roles'; end if;
  if p_status not in ('active', 'inactive') then raise exception 'Status must be active or inactive'; end if;
  if jsonb_typeof(coalesce(p_permissions, '[]'::jsonb)) <> 'array' then raise exception 'Invalid permissions'; end if;

  if v_id is null then
    insert into public.roles (name, kind, status) values (trim(p_name), p_kind, p_status) returning id into v_id;
  else
    select * into v_role from public.roles where id = v_id for update;
    if not found then raise exception 'Role not found'; end if;
    if v_role.is_system and v_role.kind = 'admin' then raise exception 'The Super Admin role is fixed and cannot be changed'; end if;
    if v_role.is_system and p_status <> 'active' then raise exception 'A system role cannot be made inactive'; end if;
    update public.roles
    set name = case when is_system then name else trim(p_name) end, status = p_status
    where id = v_id;
  end if;

  delete from public.role_permissions where role_id = v_id;
  insert into public.role_permissions (role_id, module_id, right_id)
  select v_id, (e ->> 'module_id')::uuid, (e ->> 'right_id')::uuid
  from jsonb_array_elements(coalesce(p_permissions, '[]'::jsonb)) e
  on conflict do nothing;
  return v_id;
end;
$$;

create or replace function public.admin_delete_role(p_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Only a super admin can manage roles'; end if;
  if exists (select 1 from public.roles where id = p_id and is_system) then
    raise exception 'A system role cannot be deleted';
  end if;
  if exists (select 1 from public.profiles where role_id = p_id) then
    raise exception 'This role still has users. Move them to another role first';
  end if;
  delete from public.roles where id = p_id;
end;
$$;

-- ---------- 6. Users ----------
create or replace function public.admin_list_users()
returns table (
  id uuid, email text, full_name text, company_name text, role_id uuid, role_name text,
  kind public.user_role, status text, avatar_path text, must_change_password boolean, created_at timestamptz
)
language plpgsql stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Only a super admin can list users'; end if;
  return query
    select p.id, u.email::text, p.full_name, p.company_name, p.role_id, ro.name, p.role,
           p.status, p.avatar_path, p.must_change_password, p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    join public.roles ro on ro.id = p.role_id
    order by p.created_at desc;
end;
$$;

-- Creates a working login (no e-mail confirmation needed) that must change its password.
create or replace function public.admin_create_user(
  p_email text, p_password text, p_full_name text, p_company_name text,
  p_role_id uuid, p_status text, p_avatar_path text
)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  v_id    uuid := gen_random_uuid();
  v_email text := lower(trim(p_email));
  v_role  public.roles%rowtype;
begin
  if not public.is_admin() then raise exception 'Only a super admin can create users'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then
    raise exception 'Enter a valid email address';
  end if;
  if not public.is_strong_password(p_password) then
    raise exception 'Password must be 8 to 15 characters with a capital letter, a small letter, a number and a special character';
  end if;
  if p_status not in ('active', 'inactive') then raise exception 'Status must be active or inactive'; end if;
  select * into v_role from public.roles where id = p_role_id and status = 'active';
  if not found then raise exception 'Choose an active role'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then
    raise exception 'An account with this email already exists';
  end if;

  -- handle_new_user() makes the profile (as a vendor); the update below sets the real role.
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf', 10)), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('role', 'vendor', 'full_name', trim(p_full_name),
                       'company_name', coalesce(trim(p_company_name), ''), 'email_verified', true),
    now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id,
          jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
          'email', v_id::text, now(), now(), now());

  update public.profiles
  set role = v_role.kind, role_id = v_role.id, status = p_status,
      avatar_path = nullif(trim(coalesce(p_avatar_path, '')), ''), must_change_password = true
  where id = v_id;
  return v_id;
end;
$$;

create or replace function public.admin_update_user(
  p_user_id uuid, p_full_name text, p_company_name text,
  p_role_id uuid, p_status text, p_avatar_path text
)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  v_old  public.profiles%rowtype;
  v_role public.roles%rowtype;
begin
  if not public.is_admin() then raise exception 'Only a super admin can update users'; end if;
  if p_status not in ('active', 'inactive') then raise exception 'Status must be active or inactive'; end if;
  select * into v_old from public.profiles where id = p_user_id for update;
  if not found then raise exception 'User not found'; end if;
  select * into v_role from public.roles where id = p_role_id and (status = 'active' or id = v_old.role_id);
  if not found then raise exception 'Choose an active role'; end if;

  if p_user_id = auth.uid() and (p_status <> 'active' or v_role.kind <> 'admin') then
    raise exception 'You cannot deactivate yourself or remove your own admin access';
  end if;
  -- Houses and invoices belong to a builder or vendor, so the kind cannot change under them.
  if v_role.kind <> v_old.role and (
       exists (select 1 from public.houses where owner_id = p_user_id)
    or exists (select 1 from public.invoices where builder_id = p_user_id or vendor_id = p_user_id)) then
    raise exception 'This user already has houses or invoices. Pick a role with the same dashboard type';
  end if;

  update public.profiles
  set full_name = trim(p_full_name),
      company_name = nullif(trim(coalesce(p_company_name, '')), ''),
      role = v_role.kind, role_id = v_role.id, status = p_status,
      avatar_path = nullif(trim(coalesce(p_avatar_path, '')), '')
  where id = p_user_id;
end;
$$;

-- Sets a new temporary password; the user must change it at the next login.
create or replace function public.admin_set_password(p_user_id uuid, p_password text)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Only a super admin can reset passwords'; end if;
  if not public.is_strong_password(p_password) then
    raise exception 'Password must be 8 to 15 characters with a capital letter, a small letter, a number and a special character';
  end if;
  update auth.users
  set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf', 10)), updated_at = now()
  where id = p_user_id;
  if not found then raise exception 'User not found'; end if;
  update public.profiles set must_change_password = true where id = p_user_id;
end;
$$;

-- ---------- 7. Dashboard widgets per role ----------
-- p_widgets: [{"key":"card_paid","enabled":false}, ...]
create or replace function public.admin_save_dashboard(p_role_id uuid, p_widgets jsonb)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Only a super admin can change dashboard settings'; end if;
  if not exists (select 1 from public.roles where id = p_role_id) then raise exception 'Role not found'; end if;
  if jsonb_typeof(coalesce(p_widgets, '[]'::jsonb)) <> 'array' then raise exception 'Invalid widgets'; end if;
  delete from public.dashboard_widgets where role_id = p_role_id;
  insert into public.dashboard_widgets (role_id, widget_key, enabled)
  select p_role_id, e ->> 'key', coalesce((e ->> 'enabled')::boolean, true)
  from jsonb_array_elements(coalesce(p_widgets, '[]'::jsonb)) e;
end;
$$;

-- ---------- 8. Permissions (grants + Row Level Security) ----------
revoke all on public.roles, public.modules, public.rights, public.role_permissions, public.dashboard_widgets
  from anon, authenticated;
grant select on public.roles, public.modules, public.rights, public.role_permissions, public.dashboard_widgets
  to authenticated;
-- The super admin can read (never change) all houses, invoices and payments, to open the builder and vendor pages.
drop policy if exists "admin reads houses" on public.houses;
create policy "admin reads houses" on public.houses for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin reads invoices" on public.invoices;
create policy "admin reads invoices" on public.invoices for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin reads invoice items" on public.invoice_items;
create policy "admin reads invoice items" on public.invoice_items for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin reads payments" on public.payments;
create policy "admin reads payments" on public.payments for select to authenticated using ((select public.is_admin()));

-- Modules and rights are simple lists the super admin edits directly (the policies check is_admin()).
grant insert (name, status), update (name, status), delete on public.modules to authenticated;
grant insert (name, url, status), update (name, url, status), delete on public.rights to authenticated;

drop policy if exists "admin reads roles" on public.roles;
create policy "admin reads roles" on public.roles for select to authenticated
  using ((select public.is_admin()));
drop policy if exists "admin reads role permissions" on public.role_permissions;
create policy "admin reads role permissions" on public.role_permissions for select to authenticated
  using ((select public.is_admin()));
drop policy if exists "admin reads dashboard widgets" on public.dashboard_widgets;
create policy "admin reads dashboard widgets" on public.dashboard_widgets for select to authenticated
  using ((select public.is_admin())
         or role_id = (select p.role_id from public.profiles p where p.id = (select auth.uid())));

drop policy if exists "read modules" on public.modules;
create policy "read modules" on public.modules for select to authenticated using (true);
drop policy if exists "admin adds modules" on public.modules;
create policy "admin adds modules" on public.modules for insert to authenticated
  with check ((select public.is_admin()));
drop policy if exists "admin edits modules" on public.modules;
create policy "admin edits modules" on public.modules for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin deletes modules" on public.modules;
create policy "admin deletes modules" on public.modules for delete to authenticated
  using ((select public.is_admin()) and not is_system);

drop policy if exists "read rights" on public.rights;
create policy "read rights" on public.rights for select to authenticated using (true);
drop policy if exists "admin adds rights" on public.rights;
create policy "admin adds rights" on public.rights for insert to authenticated
  with check ((select public.is_admin()));
drop policy if exists "admin edits rights" on public.rights;
create policy "admin edits rights" on public.rights for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin deletes rights" on public.rights;
create policy "admin deletes rights" on public.rights for delete to authenticated
  using ((select public.is_admin()));

revoke execute on function
  public.is_admin(), public.my_permissions(), public.clear_must_change_password(),
  public.is_strong_password(text),
  public.admin_save_role(uuid, text, public.user_role, text, jsonb),
  public.admin_delete_role(uuid),
  public.admin_list_users(),
  public.admin_create_user(text, text, text, text, uuid, text, text),
  public.admin_update_user(uuid, text, text, uuid, text, text),
  public.admin_set_password(uuid, text),
  public.admin_save_dashboard(uuid, jsonb)
from public, anon, authenticated;
grant execute on function
  public.is_admin(), public.my_permissions(), public.clear_must_change_password(),
  public.admin_save_role(uuid, text, public.user_role, text, jsonb),
  public.admin_delete_role(uuid),
  public.admin_list_users(),
  public.admin_create_user(text, text, text, text, uuid, text, text),
  public.admin_update_user(uuid, text, text, uuid, text, text),
  public.admin_set_password(uuid, text),
  public.admin_save_dashboard(uuid, jsonb)
to authenticated;

-- ---------- 9. Avatar images (Supabase Storage; skipped on a plain PostgreSQL) ----------
do $$
begin
  if to_regclass('storage.buckets') is null then
    return;
  end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
  on conflict (id) do update
    set public = true, file_size_limit = 2097152,
        allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

  execute 'drop policy if exists "admin uploads avatars" on storage.objects';
  execute $p$create policy "admin uploads avatars" on storage.objects for insert to authenticated
             with check (bucket_id = 'avatars' and public.is_admin())$p$;
  execute 'drop policy if exists "admin replaces avatars" on storage.objects';
  execute $p$create policy "admin replaces avatars" on storage.objects for update to authenticated
             using (bucket_id = 'avatars' and public.is_admin())$p$;
  execute 'drop policy if exists "admin removes avatars" on storage.objects';
  execute $p$create policy "admin removes avatars" on storage.objects for delete to authenticated
             using (bucket_id = 'avatars' and public.is_admin())$p$;
end $$;

commit;

-- Tell the Supabase API about the new tables and functions right away.
notify pgrst, 'reload schema';
