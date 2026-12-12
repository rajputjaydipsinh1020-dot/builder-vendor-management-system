# Tech Stack – Mini Builder–Vendor Management System

This document lists every technology the project uses and why it was chosen. The brief prefers **TypeScript, React / Next.js, Tailwind CSS, PostgreSQL / Supabase**, and this stack uses all four. No alternatives were needed.

> **Database decision:** the database is **Supabase** (hosted PostgreSQL). Auth, Row Level Security and database functions (RPC) all come from the same Supabase project. There is no other database and no ORM.

Requirements reference: [requirements/README.md](requirements/README.md) · REQ-NFR-16, REQ-DEL-07 · Database details: [docs/DATABASE.md](docs/DATABASE.md)

---

## 1. Summary

| Layer | Technology | Purpose |
|---|---|---|
| Language | **TypeScript 5.9** (`strict`), alias `@/* → src/*` | Type safety across pages, API routes and data types |
| Framework | **Next.js 16 App Router** + **React 19** | Server Components for reads, Route Handlers (`src/app/api/**`) for writes, `src/proxy.ts` for the session |
| Styling | **Tailwind CSS v4** + theme tokens in `src/app/globals.css` | Mobile-first responsive styling |
| UI components | **shadcn/ui** (radix base, "nova" preset; `radix-ui`, `class-variance-authority`, `cn`, `tw-animate-css`) + **lucide-react** icons | Accessible components whose code lives in `src/components/ui/` |
| Forms | React 19 **`useActionState`** + `src/lib/api-client.ts` | Pending state, error message and kept values without a form library |
| Validation | **`src/lib/validation.ts`** (plain functions) | The same checks run in the browser and in the API; the database checks again |
| Database | **Supabase Postgres** via **`@supabase/ssr`** / `supabase-js` | Persistent relational storage with constraints, enums and transactions |
| Auth | **Supabase Auth** (email + password) | Sessions in httpOnly cookies, refreshed in `src/proxy.ts` |
| Authorization | `requireRole()` in layouts + `authorize()` in API routes + **RLS** + RPC role checks | Role and ownership checked in three layers |
| Business logic in DB | **PL/pgSQL RPC** (`create_invoice`, `record_payment`, `review_invoice`, `find_house_by_code`, `dashboard_stats`) + `security_invoker` views | Atomic money changes, locked reviews, server-side totals |
| Money | `numeric` in the database; paise integers in the browser (`src/lib/money.ts`); `Intl.NumberFormat("en-IN")` | No floating-point errors; ₹1,97,351.50 style |
| QR generation | **`qrcode`** (server, PNG data URL) | One QR per house holding the link `/vendor/find?code=<ID>` |
| QR scanning | **`html5-qrcode`** (browser, loaded on demand) | Rear-camera scanning on phones and laptops |
| Unit tests | **`node:test`** run by **`tsx`** (`tests/*.test.ts`) | Money math, validators, QR parsing, search, redirects, error messages |
| Database tests | Plain SQL (`supabase/tests/*.test.sql`) run by `scripts/test-database.sh` on PostgreSQL 15+ | RLS isolation, RPC rules, dashboard numbers, seed |
| Code quality | **ESLint 9** + `eslint-config-next` (complexity, size and depth limits) | Consistent, small, readable units |
| Git hooks | **husky** + **lint-staged** + **secretlint** + **commitlint** | Block `.env` / secrets, lint staged files, Conventional Commits, typecheck + test + audit before push |
| Package manager / runtime | **npm**, **Node.js ≥ 22** | Default tooling, simple for reviewers |
| Hosting | **Vercel** (app) + **Supabase Cloud** (DB / Auth) | HTTPS, Git-based deploys, free tiers |

Not used (on purpose): Zod / React Hook Form (the forms are small; plain validators are shared instead), Supabase Realtime (pages refresh after every change; see README limitations), a service-role key (never needed: every query runs as the signed-in user under RLS).

---

## 2. Choices explained

### 2.1 Next.js 16 App Router + React 19 + TypeScript
- Pages are **Server Components**: they call `requireRole()` first, then read data with the user's Supabase session (`src/lib/queries.ts`). No data-fetching code ships to the browser.
- All writes go through **Route Handlers** wrapped in `route()` (`src/lib/api-server.ts`). It refuses cross-site `Origin`s (CSRF), turns `ApiError` into clean JSON and logs unexpected errors without request bodies.
- `src/proxy.ts` (Next 16's replacement for `middleware.ts`) refreshes the session cookie and sends anonymous visitors to `/login?next=<page>`.

### 2.2 Tailwind CSS v4 + shadcn/ui
- shadcn/ui gives accessible Radix-based parts (Select, AlertDialog, Sheet…) as source files we own. Its CSS variables are mapped to the app's slate / orange palette in `globals.css`.
- Buttons, inputs and selects were raised to a 40 px+ height for touch. Shared app pieces (`PageHeader`, `StatCard`, `StatusBadge`, `SectionCard`…) live in `src/components/common.tsx`.

### 2.3 `useActionState` + shared validators
- Each form posts through `src/lib/api-client.ts`, which shows the API's message or follows its `redirect`. What the user typed is kept on error (never the password).
- `src/lib/validation.ts` is imported by both the form and the route handler, so the rules cannot drift apart. The database repeats them with `CHECK` constraints and RPC checks.

### 2.4 Supabase as the database (Postgres + Auth + RLS)
- RLS is on for every table; vendors cannot list houses, builders see only their own houses and invoices, vendors only their own invoices.
- Money changes only through RPC functions (`security definer set search_path = ''`, with revoke / grant). They lock rows, recalculate totals from quantity × price and keep `amount_paid` in step with the `payments` table.
- `outstanding_balance` and `payment_status` are generated columns, so they can never disagree with the amounts.
- The browser never talks to Supabase directly; only the Next.js server does, with the user's cookie session and the publishable key.

### 2.5 QR: `qrcode` + `html5-qrcode`
- The house page renders a 512 px PNG (error correction M) of `https://<host>/vendor/find?code=<HOUSE_ID>`; it can be downloaded as `<HOUSE_ID>.png` or printed.
- Any phone camera opens that link. The in-app scanner accepts only this app's own link or a bare House ID.

### 2.6 Vercel + Supabase Cloud
Free tiers, HTTPS by default, deploy on push. The only configuration is two public environment variables.

### 2.7 Testing
- `npm test`: `node:test` through `tsx`, no extra framework.
- `npm run test:db`: loads a small auth stub, `schema.sql`, `policies.sql`, `upgrade-001.sql` (twice, to prove it is safe to re-run) and runs the SQL test files with `psql`.
- Manual test cases per module are in `requirements/`.

---

## 3. Data model (overview)

Full details, ER diagram and policies: [docs/DATABASE.md](docs/DATABASE.md).

| Table / view | Holds |
|---|---|
| `profiles` | One row per user: role (`builder` / `vendor`, fixed), full name, company name |
| `houses` | Builder's houses: unique `house_code` (`HSE-` + 8 hex), name, address, notes |
| `invoices` | Vendor invoice for a house: number, copies of house / builder / vendor names, total, amount paid, generated outstanding + payment status, approval status, rejection reason |
| `invoice_items` | Product lines: name, quantity, unit price, generated line total |
| `payments` | Every amount paid against an invoice, with an optional note |
| `house_purchase_summary`, `vendor_purchase_summary` | Approved totals per house / per vendor (security invoker views) |

---

## 4. Folder structure

```
src/
  app/
    api/            auth/{login,logout,register} · houses · houses/[id] · invoices · invoices/[id]/{payments,review}
    builder/        dashboard · houses (list, new, [id], [id]/edit) · invoices (list, [id])
    vendor/         dashboard · find · invoices (list, new, [id])
    login/ register/ auth/callback/
    globals.css     theme tokens + Tailwind
  components/       app components (forms, lists, dialogs, shells) + common.tsx
    ui/             shadcn/ui components (generated, not linted)
  lib/              api-client / api-server, auth, queries, validation, money, house-code,
                    search, redirect, errors, types, supabase/{env,server}
  proxy.ts          session refresh + anonymous redirect
supabase/           schema.sql · policies.sql · upgrade-001.sql · seed.sql · tests/
tests/              unit tests (node:test)
scripts/            test-database.sh
requirements/       requirements + test cases per module, phase tracker
docs/               DATABASE.md, feature docs, code-review reports
```

---

## 5. Environment variables

Copy `.env.example` to `.env.local`:

| Variable | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | Public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API keys | Public by design; RLS protects the data |

They are read only in `src/lib/supabase/env.ts`. No service-role / secret key is used or allowed, and `.env*` files (except `.env.example`) are blocked by the pre-commit hook.

---

## 6. Why this stack fits the evaluation criteria

| Criterion | How the stack supports it |
|---|---|
| Functionality | Next.js full stack + Supabase gives auth, CRUD, QR and summaries with little glue code |
| Database design | Postgres enums, foreign keys, CHECK / UNIQUE constraints, generated columns, `numeric` money, views and RPC |
| Security | Supabase Auth cookies, RLS on every table, role checks in layouts / API / database, Origin check on writes, no secret key |
| Code quality | TypeScript strict, ESLint limits, shared validators, unit + SQL tests, git hooks |
| Mobile-friendly | Tailwind mobile-first, shadcn/ui touch-sized controls, rear-camera QR scanning, QR links that any phone camera opens |
| Easy to review | One repo, SQL files in run order, a seed that recreates the worked example, requirements traced to code |
