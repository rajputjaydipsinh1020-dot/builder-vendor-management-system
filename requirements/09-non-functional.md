# 09 – Non-Functional / Technical Requirements

| Field | Value |
|---|---|
| Module code | `NFR` |
| Actors | System (applies to every module) |
| Source lines | Objective: "functional, mobile-friendly web application" · Technical: "Responsive design for desktop and mobile devices." · "Functional database with persistent records." · "Separate builder and vendor accounts." · "Secure authentication and account-level data protection." · "Proper input validation and error handling." · "Invoice information synchronized between builder and vendor accounts." · Preferred technologies |
| Related | Every module; [TECH-STACK.md](../TECH-STACK.md) |

## 1. Requirements

### 1.1 Responsive design

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-NFR-01 | Responsive on desktop and mobile | Every page works at 360px, 768px and 1280px+ widths without horizontal scrolling. Navigation collapses to a slide-out menu (`Sheet`) on mobile. Wide tables scroll inside their own card; the page itself never scrolls sideways. | Must | Technical – Responsive |
| REQ-NFR-02 | Mobile-friendly inputs | Tap targets ≥ 40px (buttons, inputs and selects are `h-10`+). Numeric fields open the numeric keypad (`inputMode="decimal"`). QR scanning works with the rear camera on mobile browsers (Chrome Android, Safari iOS). | Must | Objective – mobile-friendly |

### 1.2 Database and persistence

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-NFR-03 | Functional database with persistent records | All data (profiles, houses, invoices, items, payments) is stored in the **Supabase** database (managed PostgreSQL) and survives logout, browser restart and redeploys. | Must | Technical – Database |
| REQ-NFR-04 | Sound relational design | Normalised tables with primary keys (UUID), foreign keys, `NOT NULL`, `UNIQUE` and `CHECK` constraints, enums for statuses, `created_at` (+ `updated_at` on houses) timestamps, indexes on foreign keys and lookup columns (`house_code`). Schema kept as SQL in the repo: `supabase/schema.sql`, `policies.sql`, `upgrade-001.sql` (for databases created before the upgrade). Documented in [docs/DATABASE.md](../docs/DATABASE.md). | Must | Evaluation – Database design |
| REQ-NFR-05 | Data integrity for money | Money stored as `numeric` (`12,2` for quantity / price, `18,2` for totals), browser math in paise. Multi-row writes (invoice + items + payment) run in a single RPC transaction. | Must | Data integrity |

### 1.3 Security and account-level data protection

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-NFR-06 | Separate builder and vendor accounts | See [REQ-AUTH-05](01-authentication-accounts.md). Role checked in three layers: page layouts (`requireRole`), API route handlers (`authorize`), and the database (RLS + RPC checks). `proxy.ts` only refreshes the session and sends anonymous visitors to `/login`. | Must | Technical – Separate accounts |
| REQ-NFR-07 | Row Level Security on every table | RLS is enabled on all tables. Policies: a builder reads/writes only their own houses and invoices for their own houses; a vendor reads/writes only invoices they created; profiles are readable/editable only by their owner (role column not editable). | Must | Technical – Account-level data protection |
| REQ-NFR-08 | Secrets handled safely | Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` exist (public by design; RLS protects the data). No service-role / secret key is used anywhere. `.env*` files are git-ignored (pre-commit hook blocks them) and an `.env.example` is provided. | Must | Security |
| REQ-NFR-09 | Server is the source of truth | Every mutation is validated again on the server (`src/lib/validation.ts`) and in the database (RPC checks + `CHECK` constraints), whatever the client did. Ownership/role is taken from the session, never from request data. | Must | Security |
| REQ-NFR-10 | Web security basics | HTTPS in production. No `dangerouslySetInnerHTML` with user data (XSS). Writes go through API route handlers wrapped in `route()`, which refuses requests whose `Origin` is another site (CSRF). Errors returned to the client contain no stack traces or SQL. | Must | Security |

### 1.4 Input validation and error handling

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-NFR-11 | Client + server validation | The same functions in `src/lib/validation.ts` check forms in the browser (message at the top of the form, plus HTML `required` / `min` / `maxlength`) and in the API; the database checks again. Module rules: [01](01-authentication-accounts.md), [02](02-house-management.md), [04](04-vendor-house-identification.md), [05](05-purchase-invoice-creation.md), [06](06-payment-recording.md), [07](07-invoice-submission-approval.md). | Must | Technical – Input validation |
| REQ-NFR-12 | User-friendly error handling | Failed actions show an inline alert in plain language (`FormMessage`), keeping what the user typed. Network errors show "Could not reach the server…"; unexpected server errors "Something went wrong. Please try again." Unknown routes show a 404 page. Unexpected errors are caught by `error.tsx` boundaries with a retry button. | Must | Technical – Error handling |
| REQ-NFR-13 | Loading and double-submit protection | Submit buttons show a loading state and are disabled while pending. Pages show skeletons or spinners while loading. | Should | UX / data integrity |
| REQ-NFR-14 | Server-side error logging | Unexpected server errors are logged (`console.error` in `route()`, visible in the host's logs). Request bodies are never logged, so no passwords or tokens. (Simplified: no user ID / structured logging.) | Should | Troubleshooting |

### 1.5 Synchronization

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-NFR-15 | Invoice info synchronized between accounts | Single shared records, no duplicated invoice data per role. After any mutation, affected pages are revalidated (`revalidatePath`) so both roles see the current state on their next load. **Out of scope:** Supabase Realtime live updates. Details in [07 – REQ-APPR-11](07-invoice-submission-approval.md). | Must | Technical – Synchronized |

### 1.6 Technology and code quality

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-NFR-16 | Use the preferred technologies | TypeScript, Next.js 16 (React), Tailwind CSS + shadcn/ui, and **Supabase** as the database, as described in [TECH-STACK.md](../TECH-STACK.md). Any alternative used is explained there. | Must | Preferred technologies |
| REQ-NFR-17 | Code quality | TypeScript `strict` mode, ESLint with no errors (incl. complexity ≤ 10, function ≤ 80 lines, file ≤ 200 lines), a clear folder structure, no unused code, meaningful names. `npm run typecheck`, `npm test` and `npm run build` pass; husky hooks run them before push. | Must | Evaluation – Code quality |
| REQ-NFR-18 | Basic accessibility | Form fields have labels, colour is not the only status cue (badges have text), the app can be used with a keyboard, and contrast is AA. | Should | Good practice |
| REQ-NFR-19 | Performance | First load of the dashboard is under 3 s on a 4G connection. Lists are limited to the latest 200 rows (with search and filters to narrow them; no pagination – simplified). | Should | Good practice |

## 2. Test cases

| TC ID | Linked REQ | Title | Preconditions | Steps | Test data | Expected result | Type | Priority | Status | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-NFR-001 | REQ-NFR-01 | Layout at mobile width | App deployed | Open every main page at 360px width (DevTools device mode) | – | No horizontal scroll; content readable; menu reachable | UI | High | Not Run | |
| TC-NFR-002 | REQ-NFR-01 | Layout at tablet and desktop | App deployed | Open the same pages at 768px and 1280px | – | Layout uses the space well; tables shown as tables on desktop | UI | Medium | Not Run | |
| TC-NFR-003 | REQ-NFR-02 | Real-device mobile test | Android + iPhone | Full flow: vendor scans QR, creates invoice; builder approves | – | Works end to end; numeric keypad on number fields; rear camera used | UI | High | Not Run | |
| TC-NFR-004 | REQ-NFR-03 | Data persists | Invoice created | Log out, close the browser, log in again | – | Invoice and all values unchanged | Positive | High | Not Run | |
| TC-NFR-005 | REQ-NFR-03 | Data persists across redeploy | Data exists | Redeploy the app | – | All data still there | Positive | Medium | Not Run | |
| TC-NFR-006 | REQ-NFR-04 | Constraints enforced in DB | SQL access | Try to insert invoice_item with qty 0; duplicate house_code; invoice with an unknown house_id | – | Each insert fails with a constraint error | Negative | High | Not Run | SQL editor |
| TC-NFR-007 | REQ-NFR-05 | Transaction rollback | – | Force a failure after the header insert inside the create-invoice RPC | – | No partial invoice remains | Negative | Medium | Not Run | |
| TC-NFR-008 | REQ-NFR-07 | RLS enabled on all tables | SQL access | Run `select tablename, rowsecurity from pg_tables where schemaname='public'` | – | `rowsecurity = true` for every table | Security | High | Not Run | |
| TC-NFR-009 | REQ-NFR-07 | Anonymous API access blocked | Publishable key only, not logged in | Query `houses`, `invoices` and the summary views via REST with only the publishable key | – | Empty results / denied | Security | High | Not Run | |
| TC-NFR-010 | REQ-NFR-07 | Cross-account read via API | Logged in as Vendor 2 | `select * from invoices` via the Supabase client | – | Only Vendor 2's invoices returned | Security | High | Not Run | |
| TC-NFR-011 | REQ-NFR-08 | No secrets in the client bundle | Production build | Search built JS for `service_role` / the secret key value | – | Not found | Security | High | Not Run | |
| TC-NFR-012 | REQ-NFR-08 | .env not committed | Repo | `git ls-files | grep .env` | – | Only `.env.example` | Security | High | Not Run | |
| TC-NFR-013 | REQ-NFR-09, REQ-NFR-11 | Server validation without the client | Logged in | `POST /api/invoices` and call RPC `create_invoice` directly with an invalid payload (bypassing the form) | qty: -1 | Rejected with a validation error | Security | High | Not Run | |
| TC-NFR-014 | REQ-NFR-10 | XSS in text fields | Logged in as vendor | Product name `<script>alert(1)</script>`; builder opens the invoice | – | Shown as plain text; no script runs | Security | High | Not Run | |
| TC-NFR-015 | REQ-NFR-10 | No internal errors leaked | – | Cause a DB error (e.g. stop the network mid-action) | – | Friendly message; no SQL or stack trace in the UI/response | Security | Medium | Not Run | |
| TC-NFR-016 | REQ-NFR-12 | 404 page | – | Open `/does-not-exist` | – | Custom 404 with a link home | UI | Low | Not Run | |
| TC-NFR-017 | REQ-NFR-12 | Offline / network failure | Logged in | Go offline in DevTools and submit a form | – | "Could not reach the server. Check your internet and try again."; form data kept | Negative | Medium | Not Run | |
| TC-NFR-018 | REQ-NFR-13 | Double submit blocked | Any form | Double-click submit | – | Single record created; button disabled while saving | Negative | Medium | Not Run | |
| TC-NFR-019 | REQ-NFR-15 | Cross-role sync | Builder and vendor in two browsers | Vendor submits → builder sees it; builder approves → vendor sees it | – | Both sides show the same data after reload | Positive | High | Not Run | |
| TC-NFR-020 | REQ-NFR-16, REQ-NFR-17 | Build and lint pass | Repo cloned | `npm ci && npm run lint && npm run typecheck && npm test && npm run build` | – | All commands succeed with no TypeScript errors | Positive | High | Not Run | |
| TC-NFR-021 | REQ-NFR-18 | Keyboard and labels | – | Complete login and invoice creation using only the keyboard | – | Every field reachable and labelled; focus visible | UI | Low | Not Run | |
| TC-NFR-022 | REQ-NFR-19 | Dashboard load time | Deployed app | Lighthouse mobile run on the dashboard | – | Performance score ≥ 80; LCP < 3 s | UI | Low | Not Run | |
| TC-NFR-023 | REQ-NFR-06 | Role enforced at all three layers | One builder and one vendor account | 1. Vendor opens `/builder` (layout `requireRole`)<br>2. Vendor sends `POST /api/invoices/<id>/review` (API `authorize`)<br>3. Vendor runs `update invoices set status = 'approved'` and calls RPC `review_invoice` via the Supabase client (database) | – | 1: redirected to `/vendor`; 2: 403; 3: update denied (no update grant), RPC raises an error; no data changed | Security | High | Not Run | Complements TC-AUTH-012..015 |
| TC-NFR-024 | REQ-NFR-14 | Server errors logged without secrets | Access to Vercel / server logs | Cause an unexpected server error (e.g. Supabase unreachable) | – | Log entry has the error and stack; client gets the generic message; no password, token or cookie values logged | Positive | Low | Not Run | |
