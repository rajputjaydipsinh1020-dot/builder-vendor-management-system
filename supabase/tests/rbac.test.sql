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
