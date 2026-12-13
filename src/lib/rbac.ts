// Pure RBAC helpers (no server imports), so the browser and the tests can use them too.

/** The predefined right names shown in the "Rights" dropdown (same list as the database check). */
export const RIGHT_NAMES = ["create", "read", "update", "delete", "approve", "export", "print"] as const;
export type RightName = (typeof RIGHT_NAMES)[number];

/** The 403 text when the role lacks a right, e.g. "Unauthorized: your role does not have Invoices: create." */
export const unauthorized = (module: string, right: string) => `Unauthorized: your role does not have ${module}: ${right}.`;

/** One permission as "Module:right", e.g. "Houses:create". */
export const permissionKey = (module: string, right: string) => `${module}:${right}`;

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description True when the user's permission list contains the right on the module.
 */
export function hasPermission(granted: ReadonlySet<string>, module: string, right: string): boolean {
  return granted.has(permissionKey(module, right));
}

/** The module and right that open each admin page (the pages and the menu use the same table). */
export const ADMIN_PAGES = [
  { href: "/admin/users", label: "Users", module: "Users" },
  { href: "/admin/roles", label: "Roles", module: "Roles" },
  { href: "/admin/modules", label: "Modules", module: "Modules" },
  { href: "/admin/rights", label: "Rights", module: "Rights" },
] as const;

/** What every right switches on or off, shown on the Rights page. A role without the right gets no button and the API answers 403. */
export const ACTION_MAP: readonly { module: string; right: RightName; controls: string }[] = [
  { module: "Dashboard", right: "read", controls: "Dashboard menu item and page (the widgets shown come from Dashboard settings)" },
  { module: "Houses", right: "read", controls: "Houses / Find house menu items, house pages, house lookup by House ID or QR" },
  { module: "Houses", right: "create", controls: "Add house button and POST /api/houses" },
  { module: "Houses", right: "update", controls: "Edit in the Houses Action column and PATCH /api/houses/:id" },
  { module: "Houses", right: "delete", controls: "Delete in the Houses Action column and DELETE /api/houses/:id" },
  { module: "Houses", right: "export", controls: "Download QR button" },
  { module: "Houses", right: "print", controls: "Print QR button" },
  { module: "Invoices", right: "read", controls: "Invoices / My invoices menu items, invoice list and detail, review-pending and My invoices buttons" },
  { module: "Invoices", right: "create", controls: "New invoice / Create invoice buttons and POST /api/invoices" },
  { module: "Invoices", right: "approve", controls: "Review in the Invoices Action column, Approve / Reject form and POST /api/invoices/:id/review" },
  { module: "Payments", right: "read", controls: "Payment history and paid / outstanding figures on an invoice" },
  { module: "Payments", right: "create", controls: "Record payment in the Invoices Action column, payment form and POST /api/invoices/:id/payments" },
  { module: "Users", right: "read", controls: "Users menu item and page" },
  { module: "Users", right: "create", controls: "Add user button and POST /api/admin/users (sends the welcome e-mail)" },
  { module: "Users", right: "update", controls: "Edit (also a row click) and Reset password in the Users Action column" },
  { module: "Roles", right: "read", controls: "Roles menu item and page" },
  { module: "Roles", right: "create", controls: "Add role button" },
  { module: "Roles", right: "update", controls: "Edit in the Roles Action column (also a row click; module-by-right table)" },
  { module: "Roles", right: "delete", controls: "Delete in the Roles Action column" },
  { module: "Modules", right: "read", controls: "Modules menu item and page" },
  { module: "Modules", right: "create", controls: "Add module button" },
  { module: "Modules", right: "update", controls: "Edit in the Modules Action column (also a row click)" },
  { module: "Modules", right: "delete", controls: "Delete in the Modules Action column" },
  { module: "Rights", right: "read", controls: "Rights menu item and page" },
  { module: "Rights", right: "create", controls: "Add right button" },
  { module: "Rights", right: "update", controls: "Edit in the Rights Action column (also a row click)" },
  { module: "Rights", right: "delete", controls: "Delete in the Rights Action column" },
  { module: "Settings", right: "read", controls: "Dashboard settings menu item (sidebar System group) and page" },
  { module: "Settings", right: "update", controls: "Save dashboard settings" },
];
