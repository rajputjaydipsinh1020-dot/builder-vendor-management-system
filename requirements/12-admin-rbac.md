# 12 – Super Admin, RBAC and User Management

| Field | Value |
|---|---|
| Module code | `RBAC` |
| Actors | Super admin (all roles are managed by them); every logged-in user for the change-password and dashboard parts |
| Source | Added request (2026-12-12): super admin, roles with module rights, user management, first-login password change, per-role dashboard settings, welcome e-mail, 60 % drawers |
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
| REQ-RBAC-11 | Common sidebar, fixed Super Admin | One sidebar component for everyone. The Super Admin always holds every right on every module (also new ones); the role cannot be edited, and its role form shows the table ticked and locked. The Super Admin sees the Admin, Builder and Vendor menus and can open those pages read-only (no create / edit / approve / pay). | Must |
| REQ-RBAC-12 | Every menu item, page, button and API route follows the role's rights | A role created without a right gets no menu item or button for it and the API answers 403. The Rights page lists what each right controls (`ACTION_MAP` in `src/lib/rbac.ts`). | Must |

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
| TC-RBAC-11 | Super admin opens `/builder` and `/vendor` | Full menu stays; data visible; no add / approve / pay buttons |
| TC-RBAC-12 | New role with only `Houses:read` | No Add / Edit / Delete / Download / Print buttons, no Invoices menu; `POST /api/houses` answers 403 |
| TC-RBAC-09 | Open any drawer at 1280 px and 360 px | 60 % wide / full width |
