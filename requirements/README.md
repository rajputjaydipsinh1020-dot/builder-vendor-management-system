# Requirements & Test Cases – Mini Builder–Vendor Management System

This folder holds every requirement from the assessment brief, split **one file per module**. Each module file has its own **requirements** and **test cases**, so QA can be planned, run and tracked module by module.

- Original brief (verbatim): [00-source-requirement.md](00-source-requirement.md)
- Technology stack: [../TECH-STACK.md](../TECH-STACK.md)

---

## 1. Module index

| # | Module | Code | Actor(s) | File | REQs | TCs |
|---|---|---|---|---|---|---|
| 00 | Source requirement (verbatim) | – | – | [00-source-requirement.md](00-source-requirement.md) | – | – |
| 01 | Authentication & Accounts | `AUTH` | Builder, Vendor | [01-authentication-accounts.md](01-authentication-accounts.md) | 8 | 20 |
| 02 | House Management | `HOUSE` | Builder | [02-house-management.md](02-house-management.md) | 8 | 18 |
| 03 | House QR Code | `QR` | Builder | [03-house-qr-code.md](03-house-qr-code.md) | 6 | 13 |
| 04 | Vendor House Identification | `IDENT` | Vendor | [04-vendor-house-identification.md](04-vendor-house-identification.md) | 7 | 15 |
| 05 | Purchase / Invoice Creation | `INV` | Vendor | [05-purchase-invoice-creation.md](05-purchase-invoice-creation.md) | 8 | 20 |
| 06 | Payment Recording | `PAY` | Vendor, Builder | [06-payment-recording.md](06-payment-recording.md) | 9 | 17 |
| 07 | Invoice Submission & Approval | `APPR` | Vendor, Builder | [07-invoice-submission-approval.md](07-invoice-submission-approval.md) | 12 | 22 |
| 08 | Builder Financial Summary | `SUM` | Builder | [08-builder-financial-summary.md](08-builder-financial-summary.md) | 10 | 13 |
| 09 | Non-Functional / Technical | `NFR` | System | [09-non-functional.md](09-non-functional.md) | 19 | 24 |
| 10 | Submission & Deliverables | `DEL` | Developer | [10-submission-deliverables.md](10-submission-deliverables.md) | 9 | 13 |
| 12 | Super Admin, RBAC and User Management | `RBAC` | Super admin | [12-admin-rbac.md](12-admin-rbac.md) | 22 | 23 |
| 11 | Development phases (tracker) | – | – | [11-development-phases.md](11-development-phases.md) | – | – |
| | **Total** | | | | **106** | **186** |

### Suggested build / test order

`01 AUTH → 02 HOUSE → 03 QR → 04 IDENT → 05 INV → 06 PAY → 07 APPR → 08 SUM → 09 NFR (throughout) → 10 DEL`

---

## 2. Conventions

### IDs

| Item | Format | Example |
|---|---|---|
| Requirement | `REQ-<MODULE>-NN` | `REQ-INV-05` |
| Test case | `TC-<MODULE>-NNN` | `TC-INV-005` |

IDs are never reused or renumbered. If a requirement is dropped, mark it `Removed` instead of deleting the row.

### Priority

| Priority | Meaning |
|---|---|
| **Must** / High | Stated in the brief, or needed for it to work. Has to be done for submission. |
| **Should** / Medium | Implied by the brief or good practice. Do it if time allows. |
| Low | Nice to have / polish. |

### Test case types

`Positive` (happy path) · `Negative` (validation / wrong input) · `Security` (auth, RLS, tampering) · `UI` (responsive, usability) · `Review` (submission checklist)

### Test case template

| TC ID | Linked REQ | Title | Preconditions | Steps | Test data | Expected result | Type | Priority | Status | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-XXX-000 | REQ-XXX-00 | … | … | 1. …<br>2. … | … | … | Positive | High | Not Run | |

### Status values (update during each QA run)

| Status | Meaning |
|---|---|
| `Not Run` | Not executed yet |
| `Pass` | Result matched expected |
| `Fail` | Result did not match; put the bug link / note in **Remarks** |
| `Blocked` | Cannot run (dependency missing); give the reason in **Remarks** |
| `N/A` | Not applicable (e.g. optional feature not built) |

---

## 3. Traceability matrix

Every line of the brief → requirement IDs → test case IDs.

### Objective

| Brief line | Requirements | Test cases |
|---|---|---|
| Functional, mobile-friendly web application that connects builders and construction material vendors | REQ-NFR-01, REQ-NFR-02 (+ all functional modules) | TC-NFR-001..003, TC-DEL-005 |

### Builder requirements

| # | Brief line | Requirements | Test cases |
|---|---|---|---|
| B1 | Registration and login | REQ-AUTH-01, REQ-AUTH-02, REQ-AUTH-06, REQ-AUTH-07, REQ-AUTH-08 | TC-AUTH-001, 003–008, 010, 011, 016–020 |
| B2 | Create multiple houses with unique identification numbers | REQ-HOUSE-01..08 | TC-HOUSE-001..018 |
| B3 | Generate a unique QR code for each house | REQ-QR-01..06 | TC-QR-001..013 |
| B4 | View purchases submitted by vendors | REQ-APPR-03, REQ-APPR-04, REQ-APPR-05, REQ-APPR-12, REQ-HOUSE-05 | TC-APPR-003, 004, 005, 017, 018, 021, 022, TC-HOUSE-011 |
| B5 | Approve or reject purchase invoices | REQ-APPR-06, REQ-APPR-07, REQ-APPR-08 | TC-APPR-006..011, 015, 016 |
| B6 | View total purchases, paid amounts and outstanding balances | REQ-SUM-01..10 | TC-SUM-001..013 |

### Vendor requirements

| # | Brief line | Requirements | Test cases |
|---|---|---|---|
| V1 | Registration and login | REQ-AUTH-03, REQ-AUTH-04, REQ-AUTH-06, REQ-AUTH-07, REQ-AUTH-08 | TC-AUTH-002–007, 009–011, 016–018, 020 |
| V2 | Identify a house by scanning its QR code or entering its unique ID | REQ-IDENT-01..07, REQ-QR-05 | TC-IDENT-001..015, TC-QR-008..010 |
| V3 | Add multiple products to a purchase | REQ-INV-01, REQ-INV-02 | TC-INV-001..004, 014, 017, 018 |
| V4 | Enter product name, quantity and unit price | REQ-INV-03, REQ-INV-07, REQ-INV-08 | TC-INV-001, 009..013, 015, 016, 020 |
| V5 | Automatically calculate the invoice total | REQ-INV-04, REQ-INV-05, REQ-INV-06 | TC-INV-002, 003, 005..008, 019 |
| V6 | Record full, partial or unpaid transactions | REQ-PAY-01..09 | TC-PAY-001..017 |
| V7 | Submit the invoice to the builder | REQ-APPR-01, REQ-APPR-02 | TC-APPR-001, 002 |
| V8 | View invoice approval status | REQ-APPR-09, REQ-APPR-10, REQ-APPR-12 | TC-APPR-012, 013, 014, 020, 021 |

### Technical requirements

| # | Brief line | Requirements | Test cases |
|---|---|---|---|
| T1 | Responsive design for desktop and mobile devices | REQ-NFR-01, REQ-NFR-02 | TC-NFR-001..003, TC-INV-020, TC-QR-013, TC-SUM-013 |
| T2 | Functional database with persistent records | REQ-NFR-03, REQ-NFR-04, REQ-NFR-05 | TC-NFR-004..007, TC-HOUSE-003 |
| T3 | Separate builder and vendor accounts | REQ-AUTH-05, REQ-NFR-06 | TC-AUTH-012..015, TC-NFR-023 |
| T4 | Secure authentication and account-level data protection | REQ-AUTH-07, REQ-NFR-07..10, REQ-HOUSE-07, REQ-QR-06, REQ-IDENT-06, REQ-APPR-10, REQ-SUM-07 | TC-AUTH-010, 011, 016, 020; TC-NFR-008..015; TC-HOUSE-008, 013–015; TC-IDENT-011, 012, 015; TC-APPR-004, 014–016; TC-SUM-007 |
| T5 | Proper input validation and error handling | REQ-NFR-11..14, REQ-AUTH-08, REQ-HOUSE-01, REQ-IDENT-04, REQ-IDENT-05, REQ-INV-08, REQ-PAY-03, REQ-APPR-07 | TC-NFR-013, 015..018, 024; plus every `Negative` TC in modules 01–08 |
| T6 | Invoice information synchronized between builder and vendor accounts | REQ-APPR-11, REQ-NFR-15, REQ-PAY-07, REQ-SUM-06 | TC-APPR-003, 012, 013, 019, 020; TC-NFR-019; TC-PAY-012; TC-SUM-004, 005 |

### Preferred technologies, AI tools, submission, evaluation

| # | Brief line | Requirements | Test cases |
|---|---|---|---|
| P1 | TypeScript, React / Next.js, Tailwind CSS, PostgreSQL / Supabase; alternatives must be explained | REQ-NFR-16, REQ-DEL-07 | TC-NFR-020, TC-DEL-011 |
| A1 | AI tools allowed; must understand, explain, modify and troubleshoot the code | REQ-DEL-08 | TC-DEL-012 |
| S1 | Complete source code through a GitHub repository | REQ-DEL-01 | TC-DEL-001..003 |
| S2 | Working deployed application link | REQ-DEL-02 | TC-DEL-004, 005 |
| S3 | Demo login credentials for both accounts | REQ-DEL-03 | TC-DEL-006, 007 |
| S4 | Database structure | REQ-DEL-04, REQ-NFR-04 | TC-DEL-008, TC-NFR-006 |
| S5 | README file with installation instructions | REQ-DEL-05 | TC-DEL-009 |
| S6 | Brief explanation of any incomplete features or technical limitations | REQ-DEL-06 | TC-DEL-010 |
| E1 | Evaluation: functionality, database design, security, code quality, problem-solving, business understanding | REQ-DEL-09, REQ-NFR-04, REQ-NFR-17 | TC-DEL-013, TC-NFR-006, TC-NFR-020 |

---

## 4. Assumptions & open points

The brief leaves these points open. The decisions below are used across the module files. Change them here first if the reviewer disagrees.

| # | Topic | Decision |
|---|---|---|
| A1 | House unique ID | System-generated `HSE-` + 8 hex characters (e.g. `HSE-3FA9C21B`), unique across all builders, cannot be edited. Houses have name, address and notes (no separate city / plot fields). |
| A2 | QR payload | URL `https://<domain>/vendor/find?code=<HOUSE_CODE>`, so both the in-app scanner and a normal phone camera work. The in-app scanner accepts only links to this app's own host (or a bare House ID). |
| A3 | Which vendors can bill a house | Any registered vendor who has the house code/QR. There is no pre-approved vendor list; the builder controls this through approve/reject. |
| A4 | Who records payments | The vendor records amounts paid, as the brief says ("Record full, partial or unpaid transactions"). The builder sees them read-only. |
| A5 | What counts in builder totals | Only **Approved** invoices count in purchases/paid/outstanding. Pending is shown separately and Rejected is left out. |
| A6 | Editing after submission | Invoice items cannot be edited after submission. A rejected invoice is final (a rejection reason of 5–500 characters is required); the vendor submits a corrected new invoice. The invoice date is the submission date; there is no unit-of-measure or vendor bill-reference field. |
| A7 | Payment after submission | Vendor can add more payments to Pending/Approved invoices until fully paid; not to Rejected ones. |
| A8 | House deletion | Allowed only while the house has no invoices (button hidden otherwise; the database refuses with `on delete restrict`). |
| A9 | Currency | Single currency, INR (₹), 2 decimals. |
| A10 | Email verification | Supabase email confirmation can be turned off for the demo; demo accounts are pre-confirmed. |
| A11 | Notifications | Email/push notifications and Supabase Realtime are out of scope. Status is visible in the app on the next page load. |
| A12 | Multiple roles per email | Not allowed. One email = one account = one role. |
| A13 | Payment details | A payment has an amount and an optional note (up to 200 characters, e.g. "UPI ref 1234"). No separate payment date, mode or reference fields; `paid_at` is set by the database. |
| A14 | House-lookup rate limiting | Out of scope. House IDs have ≈ 4.3 billion values and a lookup returns only non-sensitive fields. |
| A15 | List size | Invoice lists show the latest 200 rows that match the filters (no pagination). |

---

## 5. Implementation status

Status of the code on branch `feat/requirements-gap-closure` (2026-12-12). Phase plan and task list: [11-development-phases.md](11-development-phases.md). TC `Status` columns stay `Not Run` until a QA run; automated coverage is noted below.

| Module | REQs | Built | Simplified (doc aligned to code) | Out of scope | Automated tests |
|---|---|---|---|---|---|
| 01 AUTH | 8 | 8 | REQ-AUTH-08 (no confirm-password field, no phone) | – | `tests/logic.test.ts` (validation, sign-up errors), `tests/redirect.test.ts`, SQL RLS tests |
| 02 HOUSE | 8 | 8 | REQ-HOUSE-01 (address holds city / plot) | – | SQL tests (RLS, delete restrict), `tests/search.test.ts` |
| 03 QR | 6 | 6 | – | – | `tests/logic.test.ts` (QR link, parse) |
| 04 IDENT | 7 | 7 | – | Lookup rate limiting (TC-IDENT-015) | `tests/logic.test.ts`, SQL tests (`find_house_by_code`) |
| 05 INV | 8 | 8 | REQ-INV-07 (date = submission date, no bill ref / notes) | Unit of measure (REQ-INV-03), back-dated invoice (TC-INV-016) | `tests/logic.test.ts` (money, validators), SQL tests (`create_invoice`) |
| 06 PAY | 9 | 9 | REQ-PAY-05 (note instead of date / mode / reference) | Payment date (TC-PAY-011) | `tests/logic.test.ts`, SQL tests (`record_payment`) |
| 07 APPR | 12 | 12 | – | Realtime (TC-APPR-020) | `tests/logic.test.ts` (`validateReview`), SQL tests (`review_invoice`) |
| 08 SUM | 10 | 10 | – | – | SQL tests (`dashboard_stats`, summary views), `supabase/tests/seed.test.sql` |
| 09 NFR | 19 | 19 | REQ-NFR-14 (plain error log), REQ-NFR-19 (latest 200, no pagination) | Realtime (REQ-NFR-15 option) | lint, typecheck, build, all of the above |
| 10 DEL | 9 | 7 | – | – | Pending, by the developer: REQ-DEL-01 (push to GitHub), REQ-DEL-02 (deploy + link) |

SQL tests live in `supabase/tests/` and run with `npm run test:db` (needs PostgreSQL 15+).

---

## 6. How to use this folder

1. **Before building a module:** read its requirements and business rules. They are the acceptance criteria.
2. **While building:** write unit/E2E tests named after TC IDs (e.g. `test("TC-INV-005 line total updates live", …)`) so automated results map back here.
3. **QA run:** go through the module's TC table and update `Status` and `Remarks`. Commit the updated files so progress is tracked in git.
4. **Before submission:** every `Must`/`High` TC must be `Pass`. List anything else under "Known limitations" in the main README ([REQ-DEL-06](10-submission-deliverables.md)).
5. **Completeness check:**
   ```bash
   # requirements defined
   grep -ohE '^\| REQ-[A-Z]+-[0-9]+' requirements/[01]*.md | sort -u | wc -l   # 96
   # test cases defined (README's template row is left out)
   grep -ohE '^\| TC-[A-Z]+-[0-9]+' requirements/[01]*.md | sort -u | wc -l    # 175
   ```
