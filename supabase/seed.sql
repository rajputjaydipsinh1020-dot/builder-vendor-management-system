-- =====================================================================
-- DEMO DATA : run in the Supabase SQL Editor AFTER schema.sql + policies.sql
-- (and upgrade-001.sql on an older database).
--
-- Before running, register these two accounts through the app's Register page:
--   builder@example.com  role Builder  password Demo@12345
--   vendor@example.com   role Vendor   password Demo@12345
--
-- It creates 3 houses and 5 invoices that cover every status:
--   approved / pending / rejected  and  paid / partially paid / unpaid.
-- Expected builder dashboard: purchases 1,97,351.50 · paid 88,000.00 ·
-- outstanding 1,09,351.50 · 1 pending (12,000.00) · 1 rejected.
--
-- Safe to run again: it first removes the demo houses it created before.
-- It calls the same database functions the app uses, acting as each demo
-- user, so totals and statuses follow exactly the same rules.
-- =====================================================================

do $$
declare
  v_builder uuid;
  v_vendor  uuid;
  v_a1 text; v_a2 text; v_r7 text;
  v_inv uuid;
begin
  select u.id into v_builder from auth.users u
  join public.profiles p on p.id = u.id and p.role = 'builder'
  where u.email = 'builder@example.com';
  select u.id into v_vendor from auth.users u
  join public.profiles p on p.id = u.id and p.role = 'vendor'
  where u.email = 'vendor@example.com';
  if v_builder is null or v_vendor is null then
    raise exception 'Register builder@example.com (Builder) and vendor@example.com (Vendor) in the app first';
  end if;

  -- Remove earlier demo data (invoices first: a house with invoices cannot be deleted).
  delete from public.invoices
  where house_id in (select id from public.houses
                     where owner_id = v_builder and notes = 'Demo data (seed.sql)');
  delete from public.houses where owner_id = v_builder and notes = 'Demo data (seed.sql)';

  -- Act as the builder: create the houses (owner_id defaults to auth.uid()).
  perform set_config('request.jwt.claim.sub', v_builder::text, true);
  insert into public.houses (name, address, notes) values
    ('Green Villa A1', 'Plot 12, SG Highway, Ahmedabad', 'Demo data (seed.sql)'),
    ('Green Villa A2', 'Plot 14, SG Highway, Ahmedabad', 'Demo data (seed.sql)'),
    ('Lake View Row House 7', 'Survey 88, Baner Road, Pune', 'Demo data (seed.sql)');
  select house_code into v_a1 from public.houses where owner_id = v_builder and name = 'Green Villa A1' and notes = 'Demo data (seed.sql)';
  select house_code into v_a2 from public.houses where owner_id = v_builder and name = 'Green Villa A2' and notes = 'Demo data (seed.sql)';
  select house_code into v_r7 from public.houses where owner_id = v_builder and name = 'Lake View Row House 7' and notes = 'Demo data (seed.sql)';

  -- Act as the vendor: submit 5 invoices.
  perform set_config('request.jwt.claim.sub', v_vendor::text, true);

  -- 1. Fully paid, will be approved: 100 x 380 = 38,000.00
  v_inv := public.create_invoice(v_a1,
    '[{"product_name":"UltraTech Cement 50kg (bags)","quantity":100,"unit_price":380}]', 'paid');
  perform set_config('seed.inv1', v_inv::text, true);

  -- 2. Partly paid, will be approved: 124,000 + 31,000 = 1,55,000.00, paid 50,000
  v_inv := public.create_invoice(v_a1,
    '[{"product_name":"TMT Steel Bar 12mm (ton)","quantity":2,"unit_price":62000},
      {"product_name":"TMT Steel Bar 8mm (ton)","quantity":0.5,"unit_price":62000}]',
    'partially_paid', 50000);
  perform set_config('seed.inv2', v_inv::text, true);

  -- 3. Unpaid, will be approved: 3 x 1,450.50 = 4,351.50
  v_inv := public.create_invoice(v_a2,
    '[{"product_name":"River Sand (ton)","quantity":3,"unit_price":1450.50}]', 'unpaid');
  perform set_config('seed.inv3', v_inv::text, true);

  -- 4. Partly paid, stays PENDING: 2,000 x 6 = 12,000.00, paid 2,000
  perform public.create_invoice(v_a2,
    '[{"product_name":"Red Clay Bricks (pcs)","quantity":2000,"unit_price":6}]', 'partially_paid', 2000);

  -- 5. Unpaid, will be rejected: 300 x 30 = 9,000.00
  v_inv := public.create_invoice(v_a1,
    '[{"product_name":"Vitrified Floor Tiles (sq.ft)","quantity":300,"unit_price":30}]', 'unpaid');
  perform set_config('seed.inv5', v_inv::text, true);

  -- Act as the builder: review.
  perform set_config('request.jwt.claim.sub', v_builder::text, true);
  perform public.review_invoice(current_setting('seed.inv1')::uuid, 'approved');
  perform public.review_invoice(current_setting('seed.inv2')::uuid, 'approved');
  perform public.review_invoice(current_setting('seed.inv3')::uuid, 'approved');
  perform public.review_invoice(current_setting('seed.inv5')::uuid, 'rejected',
                                'Rate does not match the purchase order');

  perform set_config('request.jwt.claim.sub', '', true);
  raise notice 'Demo data ready. Houses: %, %, % (Lake View has no invoices, so it can be deleted).', v_a1, v_a2, v_r7;
end;
$$;
