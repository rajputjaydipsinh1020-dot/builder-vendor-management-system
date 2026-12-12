# 10 – Submission & Deliverables

| Field | Value |
|---|---|
| Module code | `DEL` |
| Actor | Developer (candidate), Reviewer |
| Source lines | "Submission requirements" (6 bullets) · "AI tools" paragraph · "Preferred technologies … Alternative technologies are acceptable if you can explain your choice." · Final evaluation-focus line |

## 1. Overview

This module tracks everything that has to be handed in besides the working features. These requirements are checked with a **review checklist**, not by using the app.

## 2. Requirements

| REQ ID | Requirement | Acceptance criteria | Priority | Source |
|---|---|---|---|---|
| REQ-DEL-01 | Complete source code on GitHub | Public (or reviewer-shared) GitHub repo with all source, SQL (`supabase/schema.sql`, `policies.sql`, `upgrade-001.sql`), seed script (`supabase/seed.sql`), `.env.example`. Clean commit history. No secrets committed. | Must | Submission – GitHub repository |
| REQ-DEL-02 | Working deployed application link | App deployed (Vercel + Supabase cloud) and reachable over HTTPS. Link placed at the top of README. All main flows work on the deployed app. | Must | Submission – Deployed link |
| REQ-DEL-03 | Demo login credentials for both accounts | README lists at least one **builder** and one **vendor** demo account (email + password), with seeded houses and invoices in several states (pending/approved/rejected; paid/partial/unpaid) from `supabase/seed.sql`. | Must | Submission – Demo credentials |
| REQ-DEL-04 | Database structure | `docs/DATABASE.md` (or a README section) with an ER diagram, table list, columns/types/constraints, enums, relationships, RLS policies and DB functions. Matching SQL in `supabase/` (`schema.sql`, `policies.sql`, `upgrade-001.sql`). | Must | Submission – Database structure |
| REQ-DEL-05 | README with installation instructions | README covers prerequisites, clone, `npm install`, Supabase project setup, running migrations and seed, env variables, `npm run dev`, build, deploy and test commands. | Must | Submission – README |
| REQ-DEL-06 | Incomplete features / limitations | README section "Known limitations & incomplete features" that lists honestly anything not finished, any simplifications (e.g. no email notifications, no invoice edit after submit) and future improvements. | Must | Submission – Limitations |
| REQ-DEL-07 | Technology choices explained | [TECH-STACK.md](../TECH-STACK.md) lists every technology and explains why it was chosen. Any alternative to the preferred stack is justified. | Must | Preferred technologies |
| REQ-DEL-08 | Developer understands the code | Developer can explain the architecture, data flow, RLS policies and calculation logic, and can modify and debug the code live. AI-assisted code is reviewed and understood, not pasted blindly. Code is commented where logic is not obvious. | Must | AI tools paragraph |
| REQ-DEL-09 | Evaluation focus covered | Submission shows: functionality (modules 01–08), database design (REQ-NFR-04), security (REQ-NFR-06..10), code quality (REQ-NFR-17), problem-solving (assumptions documented) and business understanding (rules in each module). Visual design is kept clean and simple. | Must | Final line of brief |

## 3. Submission checklist (test cases)

| TC ID | Linked REQ | Check | How to verify | Expected result | Type | Priority | Status | Remarks |
|---|---|---|---|---|---|---|---|---|
| TC-DEL-001 | REQ-DEL-01 | Repo is complete and accessible | Open the repo URL in a logged-out browser / as reviewer | Source, SQL files, seed, `.env.example`, README all present | Review | High | Not Run | |
| TC-DEL-002 | REQ-DEL-01 | Fresh clone builds | `git clone … && npm ci && npm run build` | Build succeeds | Review | High | Not Run | |
| TC-DEL-003 | REQ-DEL-01 | No secrets in repo | `git log -p | grep -i "service_role\|password="` | No real secrets found | Security | High | Not Run | |
| TC-DEL-004 | REQ-DEL-02 | Deployed link works | Open the link on desktop and mobile | App loads over HTTPS; login page shown | Review | High | Not Run | |
| TC-DEL-005 | REQ-DEL-02 | Full flow on the deployed app | Run TC-AUTH-008, TC-HOUSE-001, TC-IDENT-002, TC-INV-002, TC-PAY-002, TC-APPR-006, TC-SUM-001 on production | All pass | Review | High | Not Run | |
| TC-DEL-006 | REQ-DEL-03 | Builder demo login works | Log in with the README builder credentials | Dashboard with seeded houses and invoices | Review | High | Not Run | |
| TC-DEL-007 | REQ-DEL-03 | Vendor demo login works | Log in with the README vendor credentials | Dashboard with seeded invoices in mixed statuses | Review | High | Not Run | |
| TC-DEL-008 | REQ-DEL-04 | Database doc matches the real schema | Compare `docs/DATABASE.md` with the Supabase table editor / `supabase/*.sql` | Tables, columns, constraints and RLS policies match | Review | High | Not Run | |
| TC-DEL-009 | REQ-DEL-05 | Fresh install by following the README only | A new person follows the README on a clean machine | App runs locally with seeded data, without extra help | Review | High | Not Run | |
| TC-DEL-010 | REQ-DEL-06 | Limitations section present and honest | Read the README | Section exists and matches what is actually missing | Review | Medium | Not Run | |
| TC-DEL-011 | REQ-DEL-07 | Tech stack doc | Open `TECH-STACK.md` | Every library used in `package.json` is listed with a reason | Review | Medium | Not Run | |
| TC-DEL-012 | REQ-DEL-08 | Walkthrough rehearsal | Developer explains: auth flow, RLS policy for invoices, total/payment calculation, approval RPC; makes a small live change (e.g. add a "unit" column) | Clear explanations; change done and working | Review | High | Not Run | |
| TC-DEL-013 | REQ-DEL-09 | Traceability complete | Check the matrix in [README.md](README.md#traceability-matrix) | Every brief line → REQ → TC; all Must TCs Pass | Review | High | Not Run | |
