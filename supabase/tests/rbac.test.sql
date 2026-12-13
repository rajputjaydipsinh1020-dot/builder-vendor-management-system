\set ON_ERROR_STOP on
\set QUIET on
-- RBAC / super admin tests. Runs after security_and_logic.test.sql (helpers in schema t, users b1, c1 exist).
reset role;

-- The first super admin is promoted by bootstrap-super-admin.sql (superuser); do the same here.
insert into auth.users (id, email, raw_user_meta_data)
values ('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', '{"role":"vendor","full_name":"Admin One"}');
update public.profiles set role = 'admin', role_id = (select id from public.roles where name = 'Super Admin')
where id = '00000000-0000-0000-0000-0000000000a1';
select t.expect((select count(*) from public.profiles where role_id is null) = 0, 'every profile has a role_id');

-- Non-admins are locked out of everything admin ---------------------------
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
select t.expect(not public.is_admin(), 'a builder is not an admin');
select t.denied($$select * from public.admin_list_users()$$, 'builder cannot list users');
select t.denied($$select public.admin_create_user('x@test.local','Abcdef1!','Xx Xx',null,(select id from public.roles where name='Vendor'),'active',null)$$, 'builder cannot create users');
select t.denied($$select public.admin_set_password('00000000-0000-0000-0000-0000000000c1','Abcdef1!')$$, 'builder cannot reset passwords');
select t.denied($$select public.admin_save_role(null,'Hacker','admin','active','[]')$$, 'builder cannot create roles');
select t.denied($$select public.admin_save_dashboard((select id from public.roles where name='Builder'),'[]')$$, 'builder cannot change dashboard settings');
select t.expect((select count(*) from public.roles) = 0, 'builder cannot read the roles table');
select t.denied($$update public.profiles set status = 'inactive' where id = '00000000-0000-0000-0000-0000000000b1'$$, 'user cannot change own status');
select t.denied($$update public.profiles set must_change_password = false$$, 'user cannot clear the forced password change by editing');
select t.denied($$update public.profiles set role_id = (select id from public.roles where name='Super Admin')$$, 'user cannot change own role_id');
select t.denied($$insert into public.modules (name) values ('Evil')$$, 'builder cannot add modules');
select t.denied($$insert into public.rights (name, url) values ('create','/x')$$, 'builder cannot add rights');
select t.expect((select count(*) from public.my_permissions() where module_name = 'Houses' and right_name = 'create') = 1, 'builder has Houses/create');
select t.expect((select count(*) from public.my_permissions() where module_name = 'Users') = 0, 'builder has no Users rights');

set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select t.expect((select count(*) from public.my_permissions() where module_name = 'Invoices' and right_name = 'create') = 1, 'vendor has Invoices/create');
select t.expect((select count(*) from public.my_permissions() where right_name = 'approve') = 0, 'vendor cannot approve');

-- Super admin ---------------------------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
select t.expect(public.is_admin(), 'super admin is admin');
select t.expect((select count(*) from public.roles) >= 3, 'admin reads roles');

-- The Super Admin role is fixed and always holds every right of every active module
select t.expect((select count(*) from public.my_permissions()) = (select count(*) from public.modules m cross join public.rights r where m.status = 'active' and r.status = 'active'), 'super admin has every right on every module');
select t.denied($$select public.admin_save_role((select id from public.roles where name='Super Admin'),'Super Admin','admin','active','[]')$$, 'the Super Admin role cannot be changed');
select t.expect((select count(*) from public.houses) >= 0, 'super admin can read houses (read-only policy)');

-- Modules and rights
insert into public.modules (name) values ('Reports');
select t.expect(exists (select 1 from public.modules where name = 'Reports'), 'admin adds a module');
select t.changes_nothing($$delete from public.modules where name = 'Houses'$$, 'a system module cannot be deleted');
select t.denied($$insert into public.rights (name, url) values ('fly','/x')$$, 'right name must be from the preset list');
select t.denied($$insert into public.rights (name, url) values ('export','no-slash')$$, 'right url must start with /');

-- Roles with a matrix
select public.admin_save_role(null, 'Site Manager', 'builder', 'active',
  jsonb_build_array(jsonb_build_object('module_id', (select id from public.modules where name='Houses'),
                                       'right_id',  (select id from public.rights  where name='read')))) as rid \gset
select t.expect((select count(*) from public.role_permissions where role_id = :'rid') = 1, 'admin creates a role with a matrix');
select public.admin_save_role(:'rid', 'Site Manager 2', 'builder', 'inactive', '[]');
select t.expect((select name || status from public.roles where id = :'rid') = 'Site Manager 2inactive'
            and (select count(*) from public.role_permissions where role_id = :'rid') = 0, 'admin edits role, matrix replaced');
select t.denied($$select public.admin_save_role((select id from public.roles where name='Super Admin'),'Super Admin','admin','inactive','[]')$$, 'the Super Admin role cannot be made inactive');
select t.denied($$select public.admin_delete_role((select id from public.roles where name='Builder'))$$, 'a system role cannot be deleted');
select public.admin_save_role(:'rid', 'Site Manager 2', 'builder', 'active', '[]');

-- Users
select public.admin_create_user('New.User@Test.local', 'Abcdef1!', 'New User', 'Acme', :'rid', 'active', null) as uid \gset
select t.expect((select must_change_password and role = 'builder' and role_id = :'rid'::uuid from public.profiles where id = :'uid'), 'admin creates a user with must_change_password');
select t.expect((select email from auth.users where id = :'uid') = 'new.user@test.local', 'email is stored lower-case');
select t.expect((select encrypted_password = extensions.crypt('Abcdef1!', encrypted_password) from auth.users where id = :'uid'), 'password is stored hashed and verifies');
select t.expect(exists (select 1 from auth.identities where user_id = :'uid' and provider = 'email'), 'an email identity is created');
select t.denied($$select public.admin_create_user('new.user@test.local','Abcdef1!','Dup Dup',null,(select id from public.roles where name='Vendor'),'active',null)$$, 'duplicate email is refused');
select t.denied($$select public.admin_create_user('w@test.local','abcdef1!','Weak One',null,(select id from public.roles where name='Vendor'),'active',null)$$, 'password without a capital is refused');
select t.denied($$select public.admin_create_user('w@test.local','Abcdefgh1!ABCDEFG','Weak One',null,(select id from public.roles where name='Vendor'),'active',null)$$, 'password longer than 15 is refused');
select t.denied($$select public.admin_create_user('w@test.local','Abcdefg1','Weak One',null,(select id from public.roles where name='Vendor'),'active',null)$$, 'password without a special character is refused');
select t.expect((select count(*) from public.admin_list_users() where email = 'new.user@test.local') = 1, 'admin lists users with their email');
select public.admin_update_user(:'uid', 'New User 2', null, :'rid', 'inactive', null);
select t.expect((select status = 'inactive' and full_name = 'New User 2' from public.profiles where id = :'uid'), 'admin updates a user');
select t.denied($$select public.admin_update_user('00000000-0000-0000-0000-0000000000a1','Admin One',null,(select id from public.roles where name='Super Admin'),'inactive',null)$$, 'admin cannot deactivate self');
select t.denied($$select public.admin_update_user('00000000-0000-0000-0000-0000000000b1','Builder One',null,(select id from public.roles where name='Vendor'),'active',null)$$, 'a builder with houses cannot be moved to a vendor role');
select public.admin_set_password(:'uid', 'Zyxwvu9#');
select t.expect((select must_change_password and encrypted_password = extensions.crypt('Zyxwvu9#', encrypted_password) from auth.users u join public.profiles p on p.id = u.id where u.id = :'uid'), 'admin password reset forces a change');
select t.denied(format('select public.admin_delete_role(%L)', :'rid'), 'a role with users cannot be deleted');

-- Dashboard widgets
select public.admin_save_dashboard((select id from public.roles where name='Builder'), '[{"key":"card_paid","enabled":false}]');
select t.expect((select count(*) from public.dashboard_widgets where enabled = false) = 1, 'admin saves dashboard widgets');
select t.denied($$select public.admin_save_dashboard((select id from public.roles where name='Builder'), '[{"key":"BAD KEY","enabled":false}]')$$, 'a bad widget key is refused');

-- A builder reads only their own role's widgets, and clears their own forced change
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
select t.expect((select count(*) from public.dashboard_widgets) = 1, 'builder reads widgets of their own role');
set request.jwt.claim.sub = :'uid';
select public.clear_must_change_password();
select t.expect(not (select must_change_password from public.profiles where id = :'uid'), 'user clears their own forced password change');

-- Sign-up can never create an admin, even through metadata (superuser insert, trigger still applies)
reset role;
select t.denied($$insert into auth.users (email, raw_user_meta_data) values ('evil@test.local','{"role":"admin","full_name":"Evil"}')$$, 'sign-up metadata cannot make an admin');
select t.expect((select count(*) from public.profiles where role = 'admin') = 1, 'only the bootstrapped admin exists');

-- =====================================================================
-- Regression (upgrade-003): a role's rights are enforced IN THE DATABASE too, so a user without a
-- right is refused even when they call Supabase directly with their own token (no Next.js API).
-- =====================================================================
reset role;
create function t.denied_with(stmt text, expected text, label text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if sqlerrm not like '%' || expected || '%' then raise exception 'FAIL: % (wrong error: %)', label, sqlerrm; end if;
    raise notice 'PASS: % (blocked: %)', label, sqlerrm;
    return;
  end;
  raise exception 'FAIL: % was allowed', label;
end $$;
grant execute on function t.denied_with(text, text, text) to authenticated;

select t.expect((select count(*) from public.role_permissions rp join public.roles r on r.id = rp.role_id
                 where r.is_system and r.kind = 'admin') = 0, 'the Super Admin role stores no permission rows');

-- Two read-only custom roles and one user for each, plus a house of the read-only builder.
insert into public.roles (name, kind) values ('Viewer vendor', 'vendor'), ('Viewer builder', 'builder');
insert into public.role_permissions (role_id, module_id, right_id)
select ro.id, m.id, r.id from public.roles ro, public.modules m, public.rights r
where ro.name in ('Viewer vendor', 'Viewer builder') and m.name in ('Dashboard', 'Houses', 'Invoices', 'Payments') and r.name = 'read';
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c9', 'viewer-v@test.local', '{"role":"vendor","full_name":"Viewer Vendor"}'),
  ('00000000-0000-0000-0000-0000000000b9', 'viewer-b@test.local', '{"role":"builder","full_name":"Viewer Builder"}');
insert into public.houses (owner_id, name, address) values ('00000000-0000-0000-0000-0000000000b9', 'Viewer Villa', '1 Test Road, Pune');
select house_code as viewer_code, id as viewer_house from public.houses where owner_id = '00000000-0000-0000-0000-0000000000b9' \gset

-- While c9 still has the default Vendor role: one invoice on b9's house (pending, unpaid).
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c9';
select public.create_invoice(:'viewer_code', '[{"product_name":"Sand","quantity":2,"unit_price":50}]', 'unpaid') as viewer_invoice \gset
select t.expect(public.has_permission('Invoices', 'create'), 'the default Vendor role has Invoices: create');

-- Now both users get the read-only roles.
reset role;
update public.profiles set role_id = (select id from public.roles where name = 'Viewer vendor') where id = '00000000-0000-0000-0000-0000000000c9';
update public.profiles set role_id = (select id from public.roles where name = 'Viewer builder') where id = '00000000-0000-0000-0000-0000000000b9';

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c9';
select t.expect(not public.has_permission('Invoices', 'create'), 'the read-only vendor has no Invoices: create');
select t.expect(public.has_permission('Invoices', 'read'), 'the read-only vendor keeps Invoices: read');
select t.denied_with(format('select public.create_invoice(%L, %L, %L)', :'viewer_code', '[{"product_name":"x","quantity":1,"unit_price":1}]', 'unpaid'),
  'Invoices: create', 'vendor without Invoices: create cannot create an invoice by calling the database directly');
select t.denied_with(format('select public.record_payment(%L, 10)', :'viewer_invoice'),
  'Payments: create', 'vendor without Payments: create cannot record a payment directly');
select t.expect((select count(*) from public.find_house_by_code(:'viewer_code')) = 1, 'Houses: read still finds a house by its ID');
select t.expect((select count(*) from public.invoices where id = :'viewer_invoice') = 1, 'Invoices: read still shows the own invoice');

-- Own profile: name and company only; never another user's photo folder.
select public.update_my_profile('Viewer Vendor Two', 'Viewer Co', null);
select t.expect((select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000000c9') = 'Viewer Vendor Two', 'a user edits their own name');
select t.expect((select role_id from public.profiles where id = '00000000-0000-0000-0000-0000000000c9') = (select id from public.roles where name = 'Viewer vendor'), 'editing the profile never changes the role');
select t.denied_with($$select public.update_my_profile('Viewer', '', '00000000-0000-0000-0000-0000000000b1/00000000-0000-4000-8000-000000000001.png')$$,
  'Invalid image', 'a user cannot point their photo at another user''s folder');

set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b9';
select t.denied_with(format('select public.review_invoice(%L, %L)', :'viewer_invoice', 'approved'),
  'Invoices: approve', 'builder without Invoices: approve cannot approve by calling the database directly');
select t.denied($$insert into public.houses (name, address) values ('New', '2 Test Road, Pune')$$, 'builder without Houses: create cannot insert a house');
select t.changes_nothing(format('update public.houses set name = %L where id = %L', 'Renamed', :'viewer_house'), 'builder without Houses: update cannot rename a house');
select t.changes_nothing(format('delete from public.houses where id = %L', :'viewer_house'), 'builder without Houses: delete cannot delete a house');

-- The super admin holds every right with no stored rows.
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
select t.expect(public.has_permission('Invoices', 'approve') and public.has_permission('Settings', 'update') and public.has_permission('Reports', 'read'),
  'the super admin has every right, also on modules added later');
reset role;
