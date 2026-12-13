# CLAUDE.md — Mini Builder–Vendor Management System

## Project
- Builders register houses (unique House ID + QR); vendors scan / type the House ID and submit purchase invoices; builders approve / reject; vendors record payments.
- Full-stack Next.js app (UI + route handlers) on Supabase. Spec: `requirements/` (REQ / TC IDs per module).

## Tech stack
| Layer | Value |
| --- | --- |
| Framework | Next.js 16 App Router (`src/app`), React 19 |
| Language | TypeScript 5.9 `strict`, alias `@/* → src/*` |
| Styling | Tailwind CSS v4 + **shadcn/ui** (radix base, nova preset, `components.json`) in `src/components/ui/` + theme tokens in `src/app/globals.css` · icons `lucide-react` |
| Forms / validation | `useActionState` + `src/lib/validation.ts` (no Zod / RHF) |
| DB / auth | Supabase Postgres + Auth + RLS via `@supabase/ssr`; PL/pgSQL RPC in `supabase/schema.sql`, policies in `supabase/policies.sql` |
| QR | `qrcode` (server) · `html5-qrcode` (browser, dynamic import) |
| Tests | `node:test` via `tsx` · SQL tests via `scripts/test-database.sh` |
| Lint | ESLint 9 + `eslint-config-next` (`eslint.config.mjs`) |
| Package manager | npm, Node ≥ 22 |

## Experience
- Team: 4–7 years → **Mid**.
- Code Claude writes: the project's existing patterns · comments only on non-obvious logic · a short explanation of the change.

## Commands
| Job | Command |
| --- | --- |
| Install | `npm install` |
| Dev | `npm run dev` (http://localhost:3000) |
| Build | `npm run build` |
| Lint / fix | `npm run lint` · `npm run lint:fix` · changed files: `npx eslint <files>` |
| Type-check | `npm run typecheck` |
| Test | `npm test` · DB: `npm run test:db` (needs PostgreSQL 15+, bash) |
| Audit | `npm audit --audit-level=high` |

## Folder map
- `src/app/(app)/` — signed-in route group: one `layout.tsx` (`requireUser()` + `DashboardShell`, so the sidebar never reloads) holding `builder/**`, `vendor/**`, `admin/**` (area layouts only `requireRole()`) and `profile/`.
- `src/app/api/<resource>/**/route.ts` — all writes, wrapped in `route()` from `src/lib/api-server.ts`.
- `src/components/` — app components (`common.tsx` = small shared pieces, `ConfirmDialog.tsx`, `FormDrawer.tsx` = shadcn Drawer every form opens in, `DashboardHero` / `DashboardCharts` / `RankedBars` + `charts/` = dashboard KPIs, `tables/` = react-data-table-component lists (toolbar + Action icon column), `AppTopBar.tsx` = breadcrumb + account menu, `use-drawer-form.ts` = close + toast on save, `PasswordInput.tsx` = eye toggle); `src/components/ui/` — shadcn/ui (generated via `npx shadcn add`, not linted; only touch-size, card shadow and primary-hover tweaks).
- `src/lib/` — logic, validation, queries, Supabase clients, `search.ts` (search text / invoice no.), `redirect.ts` (`safeNextPath`), `house-code.ts` (House ID + QR link), `dashboard.ts` (KPIs derived from `dashboard_stats`), `navigation.ts` (client redirects without a full reload), `profile-client.ts`.
- `src/app/(app)/admin/**` + `src/components/admin/` — super admin pages / drawers; `src/lib/{rbac,permissions,admin-*,dashboard-widgets,nav}.ts` — permissions and admin logic; `src/lib/mail/` — SMTP (nodemailer) and the welcome template.
- `src/proxy.ts` — session refresh + anonymous redirect to `/login?next=`. `tests/` — logic tests.
- `supabase/` — `schema.sql`, `policies.sql`, `upgrade-001.sql` (old databases), `upgrade-002.sql` (super admin + RBAC, all databases), `upgrade-003.sql` (rights enforced in DB, profile, monthly view) + `bootstrap-super-admin.sql`, `seed.sql` (demo data), `tests/`. Docs: `docs/DATABASE.md`, `requirements/` (+ `11-development-phases.md`).
- Full map: `.claude/skills/code-guidelines/core-skills/templates/project-rules.md`.

## Conventions
- Route handler = `route(async …)` → `authorize("<role>")` → `readBody()` + `text()` + `validate*()` → Supabase → `{ redirect }` / `{ success }`; errors are thrown as `ApiError`.
- Money changes only through RPC (`create_invoice`, `record_payment`, `review_invoice`); browser money math in paise via `src/lib/money.ts`.
- Every Supabase call checks `error`; reads in Server Components, writes via `src/lib/api-client.ts` → API route.
- Env read only in `src/lib/supabase/env.ts` (Supabase) and `src/lib/mail/env.ts` (SMTP: `SMTP_HOST/PORT/SECURE/USER/PASS`, `MAIL_FROM`, `APP_URL`; real values only in `.env.local`).
- Double quotes, semicolons, 2-space indent, named exports for components, default exports for pages.
- New tables: RLS + policies; new RPC: `security definer set search_path = ''` + revoke/grant.

## Env & secrets
- `.env.local` (git-ignored) from `.env.example`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (public by design, RLS protects data).
- Never add a service-role / secret key. Never commit `.env*` except `.env.example` (pre-commit blocks it).

## Database
- Supabase (PostgreSQL). Checklist sections: C1 (SQL), C4 (RLS / BaaS), C5 (all DBs).

## Testing
- Logic: `tests/<area>.test.ts`. DB / RLS: `supabase/tests/<area>.test.sql` (+ `run` line in `scripts/test-database.sh`). Rules: `templates/testing.md`.

## Git
- Base branch `main`; Conventional Commits (commitlint); branches `{type}/{slug}` with types `feat fix chore docs refactor test`; ticket check off.
- Husky hooks: pre-commit (.env block, branch name, core-skills lock, secretlint + ESLint on staged) · commit-msg (commitlint) · pre-push (blocks main/master, typecheck, test, audit high).

## Skills
| Skill | Use |
| --- | --- |
| `code-guidelines/core-skills` | when writing code (incl. `api-design.md`, `error-handling.md`, `git-hooks.md`) |
| `code-guidelines/project-specific` | project lead's rules; win on conflict |
| `project-code-review` | when reviewing |
| `ponytail` | reuse before writing new code |

## Commands (slash)
- `/review-code` — review vs `main`; focus `/review-code <area> [target]`; PR description flow `/review-code <n>`; fix mode `--fix-all` / `--fix <IDs>`.
- `/feature-docs <feature>` — create / update `docs/features/<feature>.md`.
- `/setup-project-context` — regenerate this toolkit.

## Docs
- `docs/README.md` = index of all docs · feature docs `docs/features/` · review reports + `open-issues.md` in `docs/code-review/`.
- Docs-first: read `docs/README.md` + the feature doc before changing code; after new / enhanced functionality ask "Create / update the doc for `<feature>`?" (not for refactor / style / test-only).

## Rules for Claude
- **Read `docs/README.md` + the feature doc before changing code.**
- Before coding read `.claude/skills/code-guidelines/core-skills/SKILL.md`, then `.claude/skills/code-guidelines/project-specific/SKILL.md`.
- Header comment on new / updated functionality with `git config user.name` (`project-rules.md › Header comment`).
- Write code for the Experience level; it never relaxes security, validation, tests, lint, header comments or project rules.
- Never edit `.claude/skills/code-guidelines/core-skills/` (generated + locked); project rules go in `project-specific/`.
- Run `npx eslint <changed files>` + `npm run typecheck` after changes.
- Never commit; never use `--no-verify`.
- Run `security-checklist.md` on every change.
- Ponytail decides HOW MUCH code. It never removes: input validation, authz, security-checklist items, loading/empty/error states, accessibility, required tests (§5b), lint/type-check. Conflict → project rules win.
