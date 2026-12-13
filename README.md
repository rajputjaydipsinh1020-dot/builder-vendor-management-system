# Mini Builder–Vendor Management System

A web app where **builders** register their houses and **vendors** (material suppliers) send purchase
invoices for those houses. Builders approve or reject invoices; vendors track payments.

**Live demo:** _add the Vercel link here after deploying (section 6)_

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 + shadcn/ui · Supabase (PostgreSQL, Auth, Row Level Security)
· `qrcode` (generate) · `html5-qrcode` (scan)

**Docs:** [TECH-STACK.md](TECH-STACK.md) · [docs/DATABASE.md](docs/DATABASE.md) (tables, ER diagram, RLS) ·
[requirements/](requirements/README.md) (requirements + test cases per module, implementation status) ·
[phase tracker](requirements/11-development-phases.md)

## Features

**Builder:** register and log in · add, edit and search houses (delete while a house has no invoices) · unique House ID
and QR code per house (any phone camera opens it) · house page with its totals and invoices · search and filter vendor
invoices · approve, or reject with a required reason · dashboard: purchases, paid, outstanding, awaiting approval,
rejected, purchases by house and by vendor.

**Vendor:** register and log in · scan a house QR or type the House ID · invoices with several products ·
automatic totals · confirm a summary before submitting · unpaid, partially paid or paid · record later payments ·
see approval status and the rejection reason.

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run `supabase/schema.sql`, then `supabase/policies.sql`.
   - **Already ran an older `schema.sql`?** Run `supabase/upgrade-001.sql` once instead. Without it the dashboards
     fail, because `dashboard_stats` now returns more columns. It is safe to run twice.
   - Then run `supabase/upgrade-002.sql` (super admin, roles / modules / rights, user management; new and old databases alike, safe to run twice).
   - Then run `supabase/upgrade-003.sql` (rights enforced in the database too, profile editing, monthly chart view; safe to run twice).
   - Predefined super admin: run `supabase/seed-super-admin.sql` once (login `super.adminjr@yopmail.com` / `Admin@123`, demo only). Or make your own account the super admin: edit the e-mail in `supabase/bootstrap-super-admin.sql` and run it once (register that account first).
3. For testing, turn **Confirm email** off (Authentication → Sign In / Providers → Email).
4. Forgot password: the reset e-mail is sent by Supabase. Set your SMTP (e.g. Gmail app password) in
   Authentication → Emails → SMTP Settings, and add `http://localhost:3000/auth/callback` (and your live
   `<site>/auth/callback`) to Authentication → URL Configuration → Redirect URLs.
5. Optional demo data: create the two demo accounts (section 3), then run `supabase/seed.sql` in the SQL Editor.
   It adds 3 houses and 5 invoices in every status, and can be run again (it replaces its own demo data).

## 2. Run locally

Needs Node.js 22 or newer.

```
npm install
copy .env.example .env.local
npm run dev
```

(On Mac or Linux use `cp` instead of `copy`.)

Fill in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Never put the Supabase **secret** key in this project. Open http://localhost:3000.

## 3. Demo logins

| Role    | Email               | Password       |
| ------- | ------------------- | -------------- |
| Builder | builder@example.com | `Demo@12345` |
| Vendor  | vendor@example.com  | `Demo@12345` |

These accounts are created once through the **Register** page of the app, choosing the matching role. Then run
`supabase/seed.sql`. The builder dashboard should show purchases ₹1,97,351.50, paid ₹88,000.00, outstanding
₹1,09,351.50, 1 invoice awaiting approval (₹12,000.00) and 1 rejected.

## 4. API routes

| Method and path                     | Who       | Purpose                             |
| ----------------------------------- | --------- | ----------------------------------- |
| `POST /api/auth/register`         | anyone    | Create a builder or vendor account  |
| `POST /api/auth/login`            | anyone    | Log in                              |
| `POST /api/auth/logout`           | logged in | Log out                             |
| `POST /api/houses`                | `Houses:create` | Create a house                |
| `GET /api/houses/by-code/:code`   | vendor    | Look up a house by House ID (New invoice drawer) |
| `POST /api/auth/change-password`  | logged in | First-login / own password change   |
| `POST /api/auth/forgot-password`  | anyone    | Send a Supabase password-reset e-mail (same answer whether or not the e-mail exists) |
| `PATCH /api/profile`              | logged in | Edit own name, company, photo (never role / status) |
| `POST /api/profile/password`      | logged in | Change own password (current password checked) |
| `POST /api/admin/users`           | `Users:create` | Create a user and e-mail the login details |
| `PATCH /api/admin/users/:id`      | `Users:update` | Edit a user (role, status, image)   |
| `POST /api/admin/users/:id/password` | `Users:update` | Reset a password (e-mailed)     |
| `POST /api/admin/roles`, `PATCH` / `DELETE /api/admin/roles/:id` | `Roles:*` | Roles and their permission matrix |
| `POST /api/admin/modules`, `PATCH` / `DELETE …/:id` | `Modules:*` | Modules                  |
| `POST /api/admin/rights`, `PATCH` / `DELETE …/:id`  | `Rights:*`  | Rights                   |
| `POST /api/admin/dashboard-settings` | `Settings:update` | Widgets shown per role    |
| `PATCH /api/houses/:id`           | `Houses:update` (owner) | Edit a house          |
| `DELETE /api/houses/:id`          | `Houses:delete` (owner) | Delete a house that has no invoices |
| `POST /api/invoices`              | `Invoices:create` | Submit an invoice           |
| `POST /api/invoices/:id/review`   | `Invoices:approve` | Approve or reject          |
| `POST /api/invoices/:id/payments` | `Payments:create` | Record a payment            |

Lists and details are read by server-rendered pages, protected by Row Level Security.

## 5. Put it on GitHub

Create an empty repository on GitHub, then:

```
git init
git add .
git status
git commit -m "Mini builder vendor management system"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/mini-builder-vendor.git
git push -u origin main
```

Check the `git status` list first: `.env.local`, `node_modules` and `.next` must not be in it.

## 6. Deploy to Vercel

1. On [vercel.com](https://vercel.com), choose **Add New → Project** and import the repository.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Deploy.
4. In Supabase, set **Authentication → URL Configuration → Site URL** to the Vercel address.

## 7. Testing

```
npm run typecheck
npm test
npm run build
```

`npm test` checks calculations, input validation, QR links, search and redirects. `npm run test:db` checks the
database rules (RLS, invoice / payment / review functions, dashboard numbers, seed); it is a bash script and needs
PostgreSQL 15+, so it does not run directly in Windows Command Prompt.

## 8. Security

- Row Level Security on all five tables; users see only their own data.
- No direct writes to invoices, items or payments; only checked database functions change them.
- Totals and balances are calculated in the database.
- Only the house's builder can approve or reject, and only once; rejecting needs a reason of 5–500 characters.
- API routes check login, role and input, and refuse requests from other websites.
- Every action is checked against the role's rights (button hidden in the UI, 403 from the API, refused in the database).
- Sessions: Supabase keeps the access JWT and refresh token in `sb-<project>-auth-token` cookies (`SameSite=Lax`,
  `Secure` in production). Every server request verifies the JWT signature with `auth.getClaims()`; a cookie is never
  trusted unchecked. The cookie is readable by the page's own JavaScript by Supabase design (the browser client needs it).

## 9. Known limitations

- Submitted invoices cannot be edited or resubmitted, and payments cannot be reversed.
- QR scanning needs a camera (`localhost` or HTTPS); there is no image upload.
- Invoice lists load the latest 200 that match the search / filters, then page through them in the browser.
- A network retry could submit the same invoice twice (the button is disabled while sending).
- No GST/tax, notifications, live (Realtime) updates or export; the other side sees changes on the next page load.
- Simplified on purpose: no unit-of-measure field (write it in the product name), the invoice date is the submission
  date, there is no vendor bill number, and a payment has an amount plus a free-text note instead of date / mode /
  reference fields.
- House-ID lookups are not rate limited (IDs have about 4.3 billion values and reveal only name, address and builder).
- A printed QR code holds the app's address; it stops working if the app moves to another domain.
