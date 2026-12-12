# 11 – Development Phases (gap closure)

| Field | Value |
|---|---|
| Purpose | Track the work that brought the code and the requirements in line with each other |
| Branch | `feat/requirements-gap-closure` (one branch, one PR into `main`) |
| Started | 2026-12-12 |
| Related | [README.md › Implementation status](README.md#5-implementation-status), [TECH-STACK.md](../TECH-STACK.md), [docs/DATABASE.md](../docs/DATABASE.md) |

## 1. Audit summary (starting point)

The app already covered most of the brief: auth with fixed roles, houses with a unique ID, QR generate / download / print, vendor lookup by ID and by scan, multi-product invoices with paise math and database totals, full / partial / unpaid payments, later payments, approve / reject through a locked RPC, and approved-only dashboards.

| Gap found | Kind | Fixed in |
|---|---|---|
| `npm run lint` failed (`validateInvoice` complexity 20 > 10) and a stray `--version/` folder | Broken | Phase 0 |
| Rejection reason optional (REQ-APPR-07) | Must | Phase 1 + 3 |
| House page did not list its invoices (REQ-HOUSE-05) | Must | Phase 3 |
| No demo seed data (REQ-DEL-03) | Must | Phase 1 |
| No database document (REQ-DEL-04); TECH-STACK.md described another stack (REQ-DEL-07) | Must | Phase 4 |
| Pending amount / rejected count, per-vendor and per-house totals (REQ-SUM-04, 05, 08) | Should | Phase 1 + 3 |
| House search and invoice count (REQ-HOUSE-04); invoice search and house filter (REQ-APPR-04) | Should | Phase 3 |
| Confirm before submitting an invoice (REQ-APPR-02) | Should | Phase 3 |
| QR held only the bare ID, so a phone camera could not open the app (TC-QR-008) | Should | Phase 3 |
| Duplicate email showed a raw Auth error (TC-AUTH-003) | Should | Phase 3 |
| Docs asked for things the code reasonably simplified (city / plot, payment mode / date, unit, bill reference, rate limit, Realtime, Zod) | Docs | Phase 4 |

## 2. Phases

Status values: `Done` · `Done – user action needed` · `Pending`.

### Phase 0 – Baseline cleanup

| # | Task | REQ / TC | Status |
|---|---|---|---|
| 0.1 | Delete the stray `--version/` folder left by husky | – | Done |
| 0.2 | Split `validateInvoice` into `validateItem()` + `validatePartPayment()` (same behaviour) | REQ-NFR-17, TC-NFR-020 | Done |

Gate: lint, typecheck, tests pass.

### Phase 1 – Database (`supabase/`)

| # | Task | REQ / TC | Status |
|---|---|---|---|
| 1.1 | `review_invoice` refuses a reject without a 5–500 character reason | REQ-APPR-07, TC-APPR-008 | Done |
| 1.2 | `dashboard_stats` returns `pending_amount` and `rejected_invoices` | REQ-SUM-05, TC-SUM-002, 003 | Done |
| 1.3 | New view `vendor_purchase_summary` (security invoker, approved only) + grants | REQ-SUM-08, TC-SUM-010 | Done |
| 1.4 | `upgrade-001.sql` for databases created with the old schema | REQ-NFR-04 | Done – user action needed: run it in the Supabase SQL editor |
| 1.5 | `seed.sql`: 3 houses, 5 invoices covering every status (the worked example in [08](08-builder-financial-summary.md)) | REQ-DEL-03, TC-SUM-001, TC-DEL-006, 007 | Done – user action needed: register the demo accounts, then run it |
| 1.6 | SQL tests: reject reason, new stats, vendor-summary isolation, seed | TC-APPR-008, TC-SUM-007 | Done (written); run with `npm run test:db` |

### Phase 2 – shadcn/ui migration (no behaviour change)

| # | Task | REQ / TC | Status |
|---|---|---|---|
| 2.1 | `shadcn init` (radix, nova preset) + components: button, input, textarea, label, card, table, badge, select, alert, alert-dialog, sheet, skeleton, separator | REQ-NFR-16 | Done |
| 2.2 | Theme tokens in `globals.css` mapped to the slate / orange palette, Fira fonts, 40px+ touch targets | REQ-NFR-01, 02, 18 | Done |
| 2.3 | `components/ui.tsx` → `components/common.tsx`; every page and form moved to shadcn parts; mobile menu = `Sheet`; confirmations = `AlertDialog` (`ConfirmDialog`) | REQ-NFR-01, TC-NFR-001, 002 | Done |
| 2.4 | `src/components/ui/**` excluded from ESLint (generated code) | REQ-NFR-17 | Done |

### Phase 3 – Feature gaps

| # | Task | REQ / TC | Status |
|---|---|---|---|
| 3.1 | QR encodes `/vendor/find?code=<ID>`; scanner and lookup accept that link (same host only) | REQ-QR-02, 05, TC-QR-004, 008, TC-IDENT-007 | Done |
| 3.2 | Anonymous visitors go to `/login?next=<page>` and come back after login (`safeNextPath`) | REQ-AUTH-07, TC-AUTH-016, TC-QR-010 | Done |
| 3.3 | House page: approved totals + this house's invoices; delete only without invoices | REQ-HOUSE-05, 08, REQ-SUM-04, TC-HOUSE-011, 017, 018 | Done |
| 3.4 | House list: search `?q=` by name or ID, invoice count | REQ-HOUSE-04, TC-HOUSE-009 | Done |
| 3.5 | Invoice lists: search (number, house, vendor / builder) + house filter, kept across status tabs | REQ-APPR-04, TC-APPR-017, 018 | Done |
| 3.6 | Reject needs a reason (`validateReview` in browser + API) and both decisions ask to confirm | REQ-APPR-06, 07, TC-APPR-006..008 | Done |
| 3.7 | Invoice summary dialog before submit | REQ-APPR-02, TC-APPR-001, 002 | Done |
| 3.8 | Builder dashboard: awaiting approval (count + amount), rejected, purchases by house and by vendor; vendor dashboard: pending amount, rejected | REQ-SUM-04, 05, 08, 09, REQ-APPR-12 | Done |
| 3.9 | Friendly sign-up errors (duplicate email, weak password, rate limit) | REQ-AUTH-01, 03, TC-AUTH-003 | Done |
| 3.10 | Unit tests: `validateReview`, split validators, QR link / parse, sign-up errors, search, redirect | REQ-NFR-17 | Done (28 tests) |
| 3.11 | Header comments on new / changed exported units | Project rule | Done |

### Phase 4 – Docs aligned to the code

| # | Task | REQ / TC | Status |
|---|---|---|---|
| 4.1 | Modules 01–10: rules, acceptance criteria and test data match the code; removed items kept as `N/A` / Out of scope; REQ-HOUSE-08 + TC-HOUSE-017, 018 added; TC-NFR-023 rewritten for the 3-layer role check | All | Done |
| 4.2 | `README.md` (this folder): counts 96 REQ / 175 TC, assumptions A1, A2, A6, A8, A11 updated, A13–A15 added, implementation status | REQ-DEL-09, TC-DEL-013 | Done |
| 4.3 | `TECH-STACK.md` rewritten for the real stack | REQ-DEL-07, TC-DEL-011 | Done |
| 4.4 | `docs/DATABASE.md`: ER diagram, tables, views, RPC, RLS, setup order | REQ-DEL-04, TC-DEL-008 | Done |
| 4.5 | Root `README.md`: upgrade + seed steps, database doc link, limitations; `CLAUDE.md` folder map; project rule "shadcn/ui is the UI kit" | REQ-DEL-05, 06 | Done |

### After the PR (developer)

| # | Task | REQ / TC | Status |
|---|---|---|---|
| 5.1 | Run `supabase/upgrade-001.sql` (existing project) or `schema.sql` + `policies.sql` (new project) | REQ-NFR-03 | Pending |
| 5.2 | Register `builder@example.com` and `vendor@example.com`, run `supabase/seed.sql` | REQ-DEL-03 | Pending |
| 5.3 | `npm run test:db` on a machine with PostgreSQL 15+ | REQ-NFR-07, TC-NFR-006..010 | Pending |
| 5.4 | Push the repo, deploy (Vercel), put the link in the README | REQ-DEL-01, 02 | Pending |
| 5.5 | Manual QA run of the module TC tables; update `Status` | TC-DEL-005 | Pending |

## 3. Commits (Conventional Commits, one per phase)

| Phase | Suggested message |
|---|---|
| 0 | `chore: remove stray husky folder and fix invoice validation complexity` |
| 1 | `feat(db): require rejection reason, add pending/rejected stats, vendor summary and seed` |
| 2 + 3 | `feat: migrate UI to shadcn/ui and add house invoices, search, filters, submit confirmation, QR link` (phases 2 and 3 were built together in the same files, so one commit is simpler than splitting hunks) |
| 4 | `docs: align requirements, tech stack, database doc and phase tracker with code` |
