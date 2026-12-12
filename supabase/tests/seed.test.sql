\set ON_ERROR_STOP on
\set QUIET on
-- seed.sql must refuse to run before the demo accounts exist ---------------
-- (it raises an error, so let psql carry on and check that nothing was saved)
\set ON_ERROR_STOP off
\ir ../seed.sql
\set ON_ERROR_STOP on
do $$
begin
  if exists (select 1 from public.houses where notes = 'Demo data (seed.sql)') then
    raise exception 'FAIL: seed ran without demo accounts';
  end if;
  raise notice 'PASS: seed refuses to run before the demo accounts are registered';
end $$;

-- Register the two demo accounts (the app does this through Supabase Auth) --
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000d0b1', 'builder@example.com', '{"role":"builder","full_name":"Demo Builder","company_name":"Shah Constructions"}'),
 ('00000000-0000-0000-0000-00000000d0c1', 'vendor@example.com',  '{"role":"vendor","full_name":"Demo Vendor","company_name":"Patel Building Materials"}');

-- Run twice: the second run must replace the data, not double it ----------
\ir ../seed.sql
\ir ../seed.sql

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000d0b1';
do $$
declare s record;
begin
  select * into s from public.dashboard_stats();
  if not (s.total_houses = 3 and s.total_invoices = 5 and s.pending_invoices = 1
          and s.rejected_invoices = 1 and s.total_purchases = 197351.50
          and s.total_paid = 88000 and s.outstanding = 109351.50 and s.pending_amount = 12000) then
    raise exception 'FAIL: seeded builder dashboard is wrong: %', s;
  end if;
  raise notice 'PASS: seeded builder dashboard matches the worked example (TC-SUM-001)';

  if (select count(*) from public.invoices where status = 'rejected' and rejection_remarks is not null) <> 1 then
    raise exception 'FAIL: seeded rejection has no reason';
  end if;
  if (select count(distinct payment_status) from public.invoices) <> 3 then
    raise exception 'FAIL: seed should cover paid, partially paid and unpaid';
  end if;
  raise notice 'PASS: seed covers every approval and payment status';
end $$;

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000d0c1';
do $$
begin
  if (select count(*) from public.invoices) <> 5 then
    raise exception 'FAIL: demo vendor should see the 5 seeded invoices';
  end if;
  raise notice 'PASS: demo vendor sees the seeded invoices';
end $$;
reset role;
