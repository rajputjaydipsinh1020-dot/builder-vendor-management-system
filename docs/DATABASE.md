# Database structure

Supabase (PostgreSQL 15+). The source of truth is the SQL in [`supabase/`](../supabase/); this page explains it. Requirements: REQ-DEL-04, REQ-NFR-03..07.

| File | What it does | When to run |
|---|---|---|
| `supabase/schema.sql` | Enums, tables, constraints, indexes, triggers, RPC functions, views | New project, first |
| `supabase/policies.sql` | Grants, Row Level Security policies, function permissions | New project, right after `schema.sql` |
| `supabase/upgrade-001.sql` | Brings a database created **before** 2026-12-12 up to date (rejection reason rule, new dashboard fields, `vendor_purchase_summary`). Safe to run more than once | Existing project only |
| `supabase/upgrade-002.sql` | Super admin + RBAC: enum value `admin`, tables `roles`, `modules`, `rights`, `role_permissions`, `dashboard_widgets`; `profiles.role_id/status/avatar_path/must_change_password`; security-definer functions `admin_*`, `my_permissions`, `clear_must_change_password`; `avatars` storage bucket. Run after `policies.sql` and `upgrade-001.sql`; safe to run twice | Every project (new and existing) |
| `supabase/upgrade-003.sql` | Rights enforced in the database: `has_permission()`, triggers `invoices_check_rights` / `payments_check_rights`, `Houses:*` checks in the house policies and `find_house_by_code`; Super Admin keeps no permission rows (all modules × rights); `update_my_profile()`; own-folder avatar uploads; view `invoice_monthly_summary`. Run after `upgrade-002.sql`; safe to run twice | Every project (new and existing) |
| `supabase/bootstrap-super-admin.sql` | Promotes one e-mail to Super Admin (edit the address first) | Once, after `upgrade-002.sql` |
| `supabase/seed.sql` | Demo data: 3 houses, 5 invoices in every status | After registering `builder@example.com` and `vendor@example.com` in the app |
| `supabase/tests/*.sql` | RLS / RPC / seed tests on a throwaway local PostgreSQL | `npm run test:db` |

---

## 1. Entity–relationship diagram

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "has (trigger)"
  PROFILES ||--o{ HOUSES : "builder owns"
  HOUSES ||--o{ INVOICES : "billed to (restrict)"
  PROFILES ||--o{ INVOICES : "builder_id"
  PROFILES ||--o{ INVOICES : "vendor_id"
  INVOICES ||--|{ INVOICE_ITEMS : "has 1-50 (cascade)"
  INVOICES ||--o{ PAYMENTS : "paid by (cascade)"
  PROFILES ||--o{ PAYMENTS : "recorded_by"

  PROFILES {
    uuid id PK "= auth.users.id"
    user_role role "builder | vendor, fixed"
    text full_name "2-100"
    text company_name "optional, <=120"
  }
  HOUSES {
    uuid id PK
    text house_code UK "HSE- + 8 hex"
    uuid owner_id FK "default auth.uid()"
    text name "2-100"
    text address "5-300"
    text notes "<=500"
    timestamptz created_at
    timestamptz updated_at "trigger"
  }
  INVOICES {
    uuid id PK
    bigint invoice_number UK "identity, shown INV-000123"
    uuid house_id FK
    uuid builder_id FK
    uuid vendor_id FK
    text house_code "copy"
    text house_name "copy"
    text builder_name "copy"
    text vendor_name "copy"
    numeric total_amount "18,2 > 0"
    numeric amount_paid "18,2, 0..total"
    numeric outstanding_balance "generated"
    payment_status payment_status "generated"
    invoice_status status "pending | approved | rejected"
    text rejection_remarks "<=500"
    timestamptz reviewed_at
    timestamptz created_at
  }
  INVOICE_ITEMS {
    uuid id PK
    uuid invoice_id FK
    int line_number "unique per invoice"
    text product_name "1-120"
    numeric quantity "12,2, 0 < q <= 1,000,000"
    numeric unit_price "12,2, 0 < p <= 10,000,000"
    numeric total_price "generated round(q x p, 2)"
  }
  PAYMENTS {
    uuid id PK
    uuid invoice_id FK
    numeric amount "18,2 > 0"
    text note "<=200"
    uuid recorded_by FK
    timestamptz paid_at "default now()"
  }
```

---

## 2. Enums

| Enum | Values |
|---|---|
| `user_role` | `builder`, `vendor` |
| `invoice_status` | `pending`, `approved`, `rejected` |
| `payment_status` | `unpaid`, `partially_paid`, `paid` |

## 3. Tables

| Table | Key rules |
|---|---|
| `profiles` | Created by trigger `on_auth_user_created` from the sign-up metadata (role must be builder or vendor). Users may update only `full_name` / `company_name`, never `role`. |
| `houses` | `house_code` is a database default (`HSE-` + first 8 hex characters of a random UUID) with a `UNIQUE` constraint. Users can insert / update only `name`, `address`, `notes`. `updated_at` set by trigger. Index on `owner_id`. |
| `invoices` | Name columns are copies taken at creation, so an invoice keeps showing what was true then and no one needs to read another user's profile. `outstanding_balance` and `payment_status` are **generated** columns. `CHECK (amount_paid <= total_amount)`. `house_id`, `builder_id`, `vendor_id` use `on delete restrict`, so a house with invoices cannot be deleted. Indexes on `(builder_id, created_at desc)`, `(vendor_id, created_at desc)`, `house_id`. |
| `invoice_items` | `total_price` is generated. Deleted only with their invoice (cascade; users cannot delete invoices). |
| `payments` | One row per amount paid (the first payment from the invoice form, then each later payment). |

## 4. Views (all `security_invoker = true`, so RLS applies to whoever reads them)

| View | Rows | Used by |
|---|---|---|
| `house_purchase_summary` | Approved totals per house: invoices, purchases, paid, outstanding | Builder dashboard "Purchases by house", house page totals |
| `vendor_purchase_summary` | Approved totals per (vendor, builder), with the vendor's newest name | Builder dashboard "Purchases by vendor" |
| `recent_transactions` | Invoices and payments in one newest-first list | Both dashboards |
| `invoice_monthly_summary` | Last 6 months: invoices, approved amount, paid amount per month | "Invoice value by month" chart on every dashboard |

## 5. Functions (RPC)

All are `set search_path = ''`. `security definer` functions check the caller themselves (`auth.uid()`, role), because they bypass RLS.

| Function | Kind | Who | What it does |
|---|---|---|---|
| `current_user_role()` | definer, stable | logged-in | Role of the caller (used by policies) |
| `find_house_by_code(code)` | definer, stable | vendor | Returns only `house_code, name, address, builder_name` for one exact code |
| `create_invoice(house_code, items jsonb, payment_status, amount_paid)` | definer | vendor | Validates 1–50 items and amounts, calculates the total, inserts invoice + items + first payment in one transaction; returns the invoice id |
| `record_payment(invoice_id, amount, note)` | definer | vendor (own invoice) | Locks the invoice, refuses rejected invoices and overpayment, inserts the payment and raises `amount_paid` |
| `review_invoice(invoice_id, decision, remarks)` | definer | builder (own house) | Locks the invoice, only from `pending`; reject needs a 5–500 character reason; sets `status`, `rejection_remarks`, `reviewed_at` |
| `dashboard_stats()` | **invoker**, stable | logged-in | Houses, invoices, pending count + amount, rejected count, and approved purchases / paid / outstanding of the caller's own rows |
| `has_permission(module, right)` | definer, stable | logged-in | True when the caller's role grants the pair (Super Admin: always, for every active module) |
| `update_my_profile(full_name, company_name, avatar_path)` | definer | logged-in | Edits the caller's own name, company and photo (photo only inside their own `<uid>/` folder); never role or status |
| `check_invoice_rights()`, `check_payment_rights()` | triggers | – | Refuse a new invoice without `Invoices:create`, a status change without `Invoices:approve` and a payment without `Payments:create` (the first payment saved with a new invoice is covered by `Invoices:create`) |
| `handle_new_user()`, `set_updated_at()` | triggers | – | Not callable by users |

Errors written with `raise exception` reach the user as plain messages (`friendlyError` in `src/lib/errors.ts`).

## 6. Permissions and Row Level Security

RLS is enabled on every table. `policies.sql` first revokes Supabase's default rights from `anon` and `authenticated`, then grants back only what is needed.

| Object | Grants to `authenticated` | Policy (rows) |
|---|---|---|
| `profiles` | select; update (`full_name`, `company_name`) | Own row only |
| `houses` | select; insert / update (`name`, `address`, `notes`); delete | Builder's own houses; insert only if the caller is a builder |
| `invoices` | select | Caller is the invoice's builder or vendor |
| `invoice_items`, `payments` | select | Only if the parent invoice is visible |
| Views | select | Inherit the table policies (security invoker) |
| Functions | execute on the RPC above (not the triggers) | Each RPC checks role and ownership |

Since `upgrade-003.sql` the role's rights are checked **in the database too**, not only in the API: a user who calls the RPC or the REST API directly with their own JWT still gets `Unauthorized: your role does not have <Module>: <right>.` (SQLSTATE 42501). House insert / update / delete policies require `Houses:create` / `update` / `delete`.

There are **no** insert / update / delete grants on `invoices`, `invoice_items` or `payments`: money changes only through the RPC functions. `anon` (not logged in) has no access to anything.

## 7. Setup order

New Supabase project:

1. SQL editor → run `supabase/schema.sql`, then `supabase/policies.sql`.
2. Register the demo accounts in the app: `builder@example.com` (Builder) and `vendor@example.com` (Vendor).
3. SQL editor → run `supabase/seed.sql`. Safe to run again: it first removes its own demo data.

Every project: then run `supabase/upgrade-002.sql` and `supabase/upgrade-003.sql` (both safe to run twice).

Existing project (created before 2026-12-12): run `supabase/upgrade-001.sql` once; without it the dashboards fail, because `dashboard_stats` returns new columns.

Expected builder dashboard after the seed: purchases ₹1,97,351.50 · paid ₹88,000.00 · outstanding ₹1,09,351.50 · awaiting approval 1 (₹12,000.00) · rejected 1 (see [requirements/08](../requirements/08-builder-financial-summary.md)).
