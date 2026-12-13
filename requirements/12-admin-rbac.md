# 12 – Super Admin, RBAC and User Management

| Field | Value |
|---|---|
| Module code | `RBAC` |
| Actors | Super admin (all roles are managed by them); every logged-in user for the change-password and dashboard parts |
| Source | Added request (2026-12-12): super admin, roles with module rights, user management, first-login password change, per-role dashboard settings, welcome e-mail, 60 % drawers. Round 2 (2026-12-13): DB-enforced rights, admin dashboard, data tables, profile, forgot password, indigo theme |
| Related | [01-authentication-accounts.md](01-authentication-accounts.md), [../docs/DATABASE.md](../docs/DATABASE.md) |

## 1. Requirements

| REQ ID | Requirement | Acceptance criteria | Priority |
|---|---|---|---|
| REQ-RBAC-01 | Super admin exists | The first super admin is promoted by running `supabase/bootstrap-super-admin.sql`. Sign-up can never create an admin. | Must |
| REQ-RBAC-02 | Roles | Form order: role name, Active / In Active radio, then a modules × rights table (checkbox per cell, "all" per row and column). System roles (Super Admin, Builder, Vendor) cannot be deleted; a role in use cannot be deleted. | Must |
| REQ-RBAC-03 | Modules | Super admin adds, edits and deletes modules (name, status). | Must |
| REQ-RBAC-04 | Rights | Right name from a preset dropdown (create, read, update, delete, approve, export, print), a URL and a status. | Must |
| REQ-RBAC-05 | Users | Super admin creates users (name, company, e-mail, role, status, profile image, temporary password), edits them and resets a password. Done through security-definer SQL functions; no service-role key. | Must |
| REQ-RBAC-06 | Permissions enforced | Pages, buttons and API routes check the (module, right) pairs of the user's role; the database still enforces data access by RLS. Inactive users cannot log in. | Must |
| REQ-RBAC-07 | First-login password change | A user created by the admin is redirected to `/change-password` until they set a new password: 8–15 characters, 1 capital, 1 small letter, 1 number, 1 special character, plus a matching confirmation. | Must |
| REQ-RBAC-08 | Dashboards by role | Builder, vendor and admin each get their own dashboard. The super admin chooses, per role, which KPIs / widgets are shown (Dashboard settings, bottom of the sidebar). | Must |
| REQ-RBAC-09 | Welcome e-mail | Creating a user sends an HTML e-mail (site logo, login link, temporary password, copyright). SMTP settings come from `.env.local`. A mail failure does not undo the user; the admin sees a warning. | Must |
| REQ-RBAC-10 | Drawers | Every form opens in a shadcn drawer: 60 % of the screen on tablet / desktop, full width on phones. | Must |
| REQ-RBAC-11 | Common sidebar, fixed Super Admin | One sidebar component for everyone. The Super Admin always holds every right on every module (also new ones); the role cannot be edited, and its role form shows the table ticked and locked. The Super Admin has no stored permission rows. It sees only the admin menu, grouped Overview / User management / Access setup / System; builder and vendor pages are not open to it. | Must |
| REQ-RBAC-12 | Every menu item, page, button and API route follows the role's rights | A role created without a right gets no menu item or button for it and the API answers 403. The Rights page lists what each right controls (`ACTION_MAP` in `src/lib/rbac.ts`). | Must |
| REQ-RBAC-13 | Rights enforced in the database | `create_invoice`, `record_payment`, `review_invoice`, house insert / update / delete and the House ID lookup are refused in PostgreSQL when the role lacks the right (`upgrade-003.sql`), so a direct call with the user's own JWT cannot skip the API check. | Must |
| REQ-RBAC-14 | Super admin dashboard | KPI cards (users, builders, vendors, roles, houses, invoices, approved, outstanding), users by role, invoices by status, invoice value by month, payment progress and newest users. Each can be switched off in Dashboard settings. | Must |
| REQ-RBAC-15 | Data tables (SEPL admin layout) | Every list page: title + description, a toolbar (search, filter dropdowns, the main "Add …" button on the right), then one data table (sort, 10 / 20 / 50 / 100 rows per page, empty state with icon). Each row ends in an **Action** column of icon buttons with tooltips (View / Edit / Reset password / Delete; an action the row cannot use is greyed out and its tooltip gives the reason); a row click opens Edit or the detail page. Edit and Delete live only there, not on detail pages. | Must |
| REQ-RBAC-16 | Drawer closes after save | A successful save closes the drawer, shows a toast (plus a warning toast when the welcome e-mail failed) and refreshes the list. | Must |
| REQ-RBAC-17 | No full reload between menu items | All signed-in areas share one layout, so the sidebar stays and only the page body reloads. | Must |
| REQ-RBAC-18 | Profile | `/profile` for every role: edit name, company and photo, and change the own password (current password checked, 8–15 rule). Role and status cannot be changed there. | Must |
| REQ-RBAC-19 | Forgot password | `/forgot-password` sends a Supabase reset e-mail; the link leads to `/change-password`. The answer is the same whether or not the e-mail exists. | Must |
| REQ-RBAC-20 | Show / hide password | Every password field has an eye icon to show or hide the text. | Should |
| REQ-RBAC-21 | Session cookie | The session JWT lives in Supabase auth cookies (`SameSite=Lax`, `Secure` in production) and is verified on every server request. | Must |
| REQ-RBAC-22 | App frame | Sticky top bar on every page after login: menu toggle (hides the sidebar on desktops, opens it on phones), breadcrumb (Dashboard › page › Details) and an account menu (My profile, Log out). Form drawers keep 60 % width with a fixed header and a fixed Cancel / Save footer. | Must |

## 2. Test cases

| TC ID | Scenario | Expected |
|---|---|---|
| TC-RBAC-01 | Non-admin calls an `admin_*` function | Rejected |
| TC-RBAC-02 | Sign up with metadata role `admin` | Account is created as builder / vendor, never admin |
| TC-RBAC-03 | Admin creates a user | Login works; `must_change_password` is true; welcome e-mail sent |
| TC-RBAC-04 | New user logs in | Redirected to `/change-password`; other pages blocked until changed |
| TC-RBAC-05 | Password `abc` / 16 characters / no special character | Each rejected with the matching rule |
| TC-RBAC-06 | Role loses `Invoices: approve` | Approve button gone and the API answers 403 |
| TC-RBAC-07 | Admin switches a KPI off for Builder | It disappears from every builder dashboard |
| TC-RBAC-08 | Set a user to In Active | Their next request signs them out with a notice |
| TC-RBAC-10 | Edit the Super Admin role | All boxes ticked and disabled, no save button; the SQL function refuses |
| TC-RBAC-11 | Super admin opens `/builder` and `/vendor` | Sent back to `/admin`; the sidebar shows only the admin groups |
| TC-RBAC-12 | New role with only `Houses:read` | No Add / Edit / Delete / Download / Print buttons, no Invoices menu; `POST /api/houses` answers 403 |
| TC-RBAC-09 | Open any drawer at 1280 px and 360 px | 60 % wide / full width |
| TC-RBAC-13 | Vendor role without `Invoices:create` calls `create_invoice` directly (SQL / REST) | Refused: "Unauthorized: your role does not have Invoices: create" (`supabase/tests/rbac.test.sql`) |
| TC-RBAC-14 | Same for `record_payment`, `review_invoice` and a house insert | Each refused; house update / delete change nothing |
| TC-RBAC-15 | A new API route without `authorize()` | `tests/rbac-routes.test.ts` fails |
| TC-RBAC-16 | Super admin opens the dashboard | Cards and charts show global figures; no builder / vendor menu |
| TC-RBAC-17 | Edit a house from the Houses list Action column, then save | Drawer closes, success toast, list updated; house detail page has no Edit / Delete |
| TC-RBAC-18 | Click between sidebar items | No full-screen loader; sidebar stays |
| TC-RBAC-19 | Change own password on `/profile` with a wrong current password | Refused; with the right one, saved |
| TC-RBAC-20 | Forgot password for a known and an unknown e-mail | Same message; the known one gets the reset mail and the link opens `/change-password` |
| TC-RBAC-21 | Click the eye icon on a password field | Text shown / hidden; the label says which |
| TC-RBAC-22 | DevTools → Cookies after login | `sb-…-auth-token` cookie, `SameSite=Lax` (`Secure` on HTTPS); editing it logs the user out |
| TC-RBAC-23 | Open Users, Houses, Invoices | Toolbar with search, filters and the Add button; Action icons per row; a house with invoices shows Delete greyed out "Has invoices"; breadcrumb names the page |
