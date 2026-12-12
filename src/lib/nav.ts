// The sidebar menu of each kind of account. A link shows only when the user's role has "read" on its module.
import { hasPermission } from "./rbac";
import type { Role } from "./types";

// Icons travel as names (a Server Component cannot pass a component to a Client Component).
export type IconName = "dashboard" | "houses" | "invoices" | "find" | "users" | "roles" | "modules" | "rights";
export type NavLink = { href: string; label: string; icon: IconName; module: string };
export type NavGroup = { title: string; links: NavLink[] };

const NAV: Record<Role, NavLink[]> = {
  builder: [
    { href: "/builder", label: "Dashboard", icon: "dashboard", module: "Dashboard" },
    { href: "/builder/houses", label: "Houses", icon: "houses", module: "Houses" },
    { href: "/builder/invoices", label: "Invoices", icon: "invoices", module: "Invoices" },
  ],
  vendor: [
    { href: "/vendor", label: "Dashboard", icon: "dashboard", module: "Dashboard" },
    { href: "/vendor/find", label: "Find house / Scan QR", icon: "find", module: "Houses" },
    { href: "/vendor/invoices", label: "My invoices", icon: "invoices", module: "Invoices" },
  ],
  admin: [
    { href: "/admin", label: "Dashboard", icon: "dashboard", module: "Dashboard" },
    { href: "/admin/users", label: "Users", icon: "users", module: "Users" },
    { href: "/admin/roles", label: "Roles", icon: "roles", module: "Roles" },
    { href: "/admin/modules", label: "Modules", icon: "modules", module: "Modules" },
    { href: "/admin/rights", label: "Rights", icon: "rights", module: "Rights" },
  ],
};

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description The menu groups this user may see, from their permission set (super admin: all three).
 */
export function navFor(role: Role, granted: ReadonlySet<string>): NavGroup[] {
  // One common sidebar: the super admin sees every menu (Admin, Builder, Vendor); others see their own.
  const kinds: Role[] = role === "admin" ? ["admin", "builder", "vendor"] : [role];
  return kinds
    .map((kind) => ({ title: kind === "admin" ? "Admin" : kind === "builder" ? "Builder" : "Vendor",
      links: NAV[kind].filter((link) => hasPermission(granted, link.module, "read")) }))
    .filter((group) => group.links.length > 0);
}
