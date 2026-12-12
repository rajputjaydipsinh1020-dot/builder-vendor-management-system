\set ON_ERROR_STOP on
\set QUIET on
-- Test helpers ----------------------------------------------------------
create schema t;
grant usage on schema t to anon, authenticated;
-- expect(): condition must be true
create function t.expect(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAIL: %', label; end if;
  raise notice 'PASS: %', label;
end $$;
-- denied(): the statement must raise an error
create function t.denied(stmt text, label text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    raise notice 'PASS: % (blocked: %)', label, sqlerrm;
    return;
  end;
  raise exception 'FAIL: % was allowed', label;
end $$;
-- changes_nothing(): statement runs but must affect 0 rows
create function t.changes_nothing(stmt text, label text) returns void language plpgsql as $$
declare n int;
begin
  execute stmt; get diagnostics n = row_count;
  perform t.expect(n = 0, label);
end $$;
grant execute on all functions in schema t to anon, authenticated;

-- Four users: two builders, two vendors ---------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000b1','b1@test.local','{"role":"builder","full_name":"Builder One","company_name":"One Constructions"}'),
 ('00000000-0000-0000-0000-0000000000b2','b2@test.local','{"role":"builder","full_name":"Builder Two"}'),
 ('00000000-0000-0000-0000-0000000000c1','v1@test.local','{"role":"vendor","full_name":"Vendor One"}'),
 ('00000000-0000-0000-0000-0000000000c2','v2@test.local','{"role":"vendor","full_name":"Vendor Two"}');
select t.expect((select count(*) from public.profiles) = 4, 'registration creates a profile');
select t.denied($$insert into auth.users (email, raw_user_meta_data) values ('x@test.local','{"role":"admin","full_name":"Bad"}')$$, 'cannot register with role admin');

set role authenticated;

-- Builder 1 creates houses ----------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into public.houses (name, address) values ('Villa A', '12 Lake Road, Pune'), ('Villa B', '14 Lake Road, Pune');
select t.expect((select count(*) from public.houses) = 2, 'builder creates multiple houses');
select t.expect((select count(distinct house_code) from public.houses where house_code ~ '^HSE-[0-9A-F]{8}$') = 2, 'each house gets a unique House ID');
select house_code as code from public.houses where name = 'Villa A' \gset
select house_code as code_b from public.houses where name = 'Villa B' \gset
select set_config('t.code', :'code', false), set_config('t.code_b', :'code_b', false) \g /dev/null
select t.denied($$insert into public.houses (owner_id,name,address) values ('00000000-0000-0000-0000-0000000000b2','Fake','Fake address 1')$$, 'builder cannot create a house for someone else');
select t.denied($$update public.houses set house_code = 'HSE-00000000'$$, 'House ID cannot be changed');
select t.denied($$update public.profiles set role = 'vendor'$$, 'user cannot change own role');
update public.houses set name = 'Villa A1' where name = 'Villa A';
select t.expect((select count(*) from public.houses where name = 'Villa A1') = 1, 'builder edits own house');
select t.denied(format('select * from public.find_house_by_code(%L)', :'code'), 'builder cannot use vendor house search');
select t.denied(format('select public.create_invoice(%L, %L, %L)', :'code', '[{"product_name":"x","quantity":1,"unit_price":1}]', 'unpaid'), 'builder cannot create invoices');

-- Builder 2 is isolated -------------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
select t.expect((select count(*) from public.houses) = 0, 'other builder sees no houses');
select t.changes_nothing($$update public.houses set name = 'Hacked'$$, 'other builder cannot edit houses');
select t.changes_nothing($$delete from public.houses$$, 'other builder cannot delete houses');
select t.expect((select count(*) from public.profiles) = 1, 'user reads only own profile');

-- Vendor 1 searches and invoices ----------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select t.expect((select count(*) from public.houses) = 0, 'vendor cannot list houses');
select t.expect((select builder_name from public.find_house_by_code('  ' || lower(:'code') || ' ')) = 'One Constructions', 'vendor finds a house by House ID');
select t.denied($$insert into public.houses (name,address) values ('V','Vendor address')$$, 'vendor cannot create houses');
select t.denied($$select public.create_invoice('HSE-NOPE0000','[{"product_name":"x","quantity":1,"unit_price":1}]','unpaid')$$, 'invalid House ID rejected');
select t.denied(format('select public.create_invoice(%L, %L, %L)', :'code', '[]', 'unpaid'), 'empty invoice rejected');
select t.denied(format('select public.create_invoice(%L, %L, %L)', :'code', '[{"product_name":"x","quantity":-1,"unit_price":5}]', 'unpaid'), 'negative quantity rejected');
select t.denied(format('select public.create_invoice(%L, %L, %L)', :'code', '[{"product_name":"x","quantity":1,"unit_price":-5}]', 'unpaid'), 'negative price rejected');
select t.denied(format('select public.create_invoice(%L, %L, %L)', :'code', '[{"product_name":" ","quantity":1,"unit_price":5}]', 'unpaid'), 'blank product name rejected');
select t.denied(format('select public.create_invoice(%L, %L, %L)', :'code', '[{"product_name":"x","quantity":"2","unit_price":5}]', 'unpaid'), 'text quantity rejected');
select t.denied(format('select public.create_invoice(%L, %L, %L)', :'code', '[{"product_name":"x","quantity":1.005,"unit_price":5}]', 'unpaid'), 'more than 2 decimals rejected');
select t.denied(format('select public.create_invoice(%L, %L, %L, 100)', :'code', '[{"product_name":"x","quantity":1,"unit_price":100}]', 'partially_paid'), 'part payment equal to total rejected');
select t.expect((select count(*) from public.invoices) = 0, 'failed invoices leave nothing behind');

select public.create_invoice(:'code', '[{"product_name":"Cement","quantity":10,"unit_price":380},{"product_name":"Sand","quantity":2.5,"unit_price":1200.50}]', 'partially_paid', 1000) as inv1 \gset
select public.create_invoice(:'code', '[{"product_name":"Bricks","quantity":1000,"unit_price":9}]', 'paid') as inv2 \gset
select public.create_invoice(:'code', '[{"product_name":"Steel","quantity":3,"unit_price":0.35}]', 'unpaid', 999) as inv3 \gset
select set_config('t.inv1', :'inv1', false), set_config('t.inv2', :'inv2', false), set_config('t.inv3', :'inv3', false) \g /dev/null

select t.expect((select total_amount = 6801.25 and amount_paid = 1000 and outstanding_balance = 5801.25 and payment_status = 'partially_paid' and status = 'pending' from public.invoices where id = :'inv1'), 'totals, balance, part-paid and pending are calculated');
select t.expect((select total_price from public.invoice_items where invoice_id = :'inv1' and line_number = 2) = 3001.25, 'line total calculated');
select t.expect((select amount_paid = 9000 and outstanding_balance = 0 and payment_status = 'paid' from public.invoices where id = :'inv2'), 'fully paid invoice');
select t.expect((select amount_paid = 0 and total_amount = 1.05 and payment_status = 'unpaid' from public.invoices where id = :'inv3'), 'unpaid ignores any sent amount');

select t.denied(format('update public.invoices set status = %L', 'approved'), 'vendor cannot approve by updating');
select t.denied(format('select public.review_invoice(%L, %L)', :'inv1', 'approved'), 'vendor cannot approve own invoice');
select t.denied($$insert into public.payments (invoice_id, amount, recorded_by) values (current_setting('t.inv1')::uuid, 1, auth.uid())$$, 'no direct payment inserts');
select t.denied($$delete from public.invoices$$, 'invoices cannot be deleted by users');

select t.denied(format('select public.record_payment(%L, 5801.26)', :'inv1'), 'overpayment rejected');
select t.denied(format('select public.record_payment(%L, -5)', :'inv1'), 'negative payment rejected');
select t.denied(format('select public.record_payment(%L, 0)', :'inv1'), 'zero payment rejected');
select public.record_payment(:'inv1', 801.25, 'UPI') \g /dev/null
select t.expect((select amount_paid = 1801.25 and outstanding_balance = 5000 from public.invoices where id = :'inv1'), 'later payment updates the balance');

-- Vendor 2 is isolated ---------------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
select t.expect((select count(*) from public.invoices) = 0, 'other vendor sees no invoices');
select t.expect((select count(*) from public.invoice_items) = 0, 'other vendor sees no items');
select t.expect((select count(*) from public.payments) = 0, 'other vendor sees no payments');
select t.expect((select count(*) from public.recent_transactions) = 0, 'views also respect RLS');
select t.expect((select count(*) from public.vendor_purchase_summary) = 0, 'vendor summary respects RLS');
select t.denied(format('select public.record_payment(%L, 1)', :'inv1'), 'other vendor cannot add a payment');

-- Builder 2 cannot touch builder 1's invoices ----------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
select t.expect((select count(*) from public.invoices) = 0, 'other builder sees no invoices');
select t.denied(format('select public.review_invoice(%L, %L)', :'inv1', 'approved'), 'other builder cannot review');
select t.expect((select total_purchases = 0 and pending_invoices = 0 and pending_amount = 0 from public.dashboard_stats()), 'other builder dashboard is empty');
select t.expect((select count(*) from public.vendor_purchase_summary) = 0, 'other builder sees no vendor summary');

-- Builder 1 reviews -------------------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
select t.expect((select pending_invoices = 3 and total_purchases = 0 and pending_amount = 15802.30 and rejected_invoices = 0 from public.dashboard_stats()), 'pending invoices are shown separately, not as purchases (TC-SUM-002)');
select t.denied(format('select public.review_invoice(%L, %L)', :'inv3', 'rejected'), 'reject without a reason is blocked (TC-APPR-008)');
select t.denied(format('select public.review_invoice(%L, %L, %L)', :'inv3', 'rejected', '  ab  '), 'reject with a too-short reason is blocked');
select t.denied(format('select public.review_invoice(%L, %L)', :'inv1', 'pending'), 'decision must be approve or reject');
select public.review_invoice(:'inv1', 'approved') \g /dev/null
select public.review_invoice(:'inv2', 'approved') \g /dev/null
select public.review_invoice(:'inv3', 'rejected', 'Wrong quantity') \g /dev/null
select t.denied(format('select public.review_invoice(%L, %L)', :'inv3', 'approved'), 'a reviewed invoice cannot be reviewed again');
select t.expect((select rejection_remarks from public.invoices where id = :'inv3') = 'Wrong quantity', 'rejection remarks saved');
select t.expect((select total_houses = 2 and pending_invoices = 0 and total_purchases = 15801.25 and total_paid = 10801.25 and outstanding = 5000 from public.dashboard_stats()), 'dashboard counts approved invoices only');
select t.expect((select approved_invoices = 2 and total_purchases = 15801.25 from public.house_purchase_summary), 'purchase summary per house');
select t.expect((select rejected_invoices = 1 and pending_amount = 0 from public.dashboard_stats()), 'rejected invoices are counted, not added (TC-SUM-003)');
select t.expect((select count(*) = 1 and min(vendor_name) = 'Vendor One' and sum(approved_invoices) = 2 and sum(total_purchases) = 15801.25 and sum(outstanding) = 5000 from public.vendor_purchase_summary), 'purchase summary per vendor (TC-SUM-010)');
select t.expect((select count(*) from public.recent_transactions) = 6, 'recent transactions list invoices and payments');
select t.denied(format('delete from public.houses where house_code = %L', :'code'), 'house with invoices cannot be deleted');
delete from public.houses where house_code = :'code_b';
select t.expect((select count(*) from public.houses) = 1, 'house without invoices can be deleted');

set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select t.denied(format('select public.record_payment(%L, 1)', :'inv3'), 'no payment on a rejected invoice');
select t.expect((select status from public.invoices where id = :'inv3') = 'rejected', 'vendor sees approval status');

-- Not logged in -----------------------------------------------------------
set role anon;
set request.jwt.claim.sub = '';
select t.denied('select * from public.houses', 'visitor cannot read houses');
select t.denied('select * from public.invoices', 'visitor cannot read invoices');
select t.denied('select * from public.vendor_purchase_summary', 'visitor cannot read the vendor summary');
select t.denied('select * from public.profiles', 'visitor cannot read profiles');
select t.denied('select * from public.dashboard_stats()', 'visitor cannot call functions');
select t.denied($$select * from public.find_house_by_code('HSE-00000000')$$, 'visitor cannot search houses');
