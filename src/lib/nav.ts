// The sidebar menu of each kind of account, in groups. A link shows only when the user's role has
// "read" on its module; a group with no visible link is hidden.
import { hasPermission } from "./rbac";
import type { Role } from "./types";

// Icons travel as names (a Server Component cannot pass a component to a Client Component).
export type IconName = "dashboard" | "houses" | "invoices" | "find" | "users" | "roles" | "modules" | "rights" | "settings";
export type NavLink = { href: string; label: string; icon: IconName; module: string };
export type NavGroup = { title: string; links: NavLink[] };

const NAV: Record<Role, NavGroup[]> = {
  builder: [
    { title: "Overview", links: [{ href: "/builder", label: "Dashboard", icon: "dashboard", module: "Dashboard" }] },
    {
      title: "Projects",
      links: [
        { href: "/builder/houses", label: "Houses", icon: "houses", module: "Houses" },
        { href: "/builder/invoices", label: "Invoices", icon: "invoices", module: "Invoices" },
      ],
    },
  ],
  vendor: [
    { title: "Overview", links: [{ href: "/vendor", label: "Dashboard", icon: "dashboard", module: "Dashboard" }] },
    {
      title: "Sales",
      links: [
        { href: "/vendor/find", label: "Find house / Scan QR", icon: "find", module: "Houses" },
        { href: "/vendor/invoices", label: "My invoices", icon: "invoices", module: "Invoices" },
      ],
    },
  ],
  admin: [
    { title: "Overview", links: [{ href: "/admin", label: "Dashboard", icon: "dashboard", module: "Dashboard" }] },
    {
      title: "User management",
      links: [
        { href: "/admin/users", label: "Users", icon: "users", module: "Users" },
        { href: "/admin/roles", label: "Roles & permissions", icon: "roles", module: "Roles" },
      ],
    },
    {
      title: "Access setup",
      links: [
        { href: "/admin/modules", label: "Modules", icon: "modules", module: "Modules" },
        { href: "/admin/rights", label: "Rights", icon: "rights", module: "Rights" },
      ],
    },
    { title: "System", links: [{ href: "/admin/settings", label: "Dashboard settings", icon: "settings", module: "Settings" }] },
  ],
};

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-13
 * @description The menu groups of the user's own kind of account, keeping only links their role may read.
 * Each account sees only its own area (the super admin has no builder / vendor menu).
 */
export function navFor(role: Role, granted: ReadonlySet<string>): NavGroup[] {
  return NAV[role]
    .map((group) => ({ ...group, links: group.links.filter((link) => hasPermission(granted, link.module, "read")) }))
    .filter((group) => group.links.length > 0);
}

export type Crumb = { label: string; href?: string };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Breadcrumb of the top bar for a page: Dashboard › menu item › New / Details. The last crumb
 * has no link (it is the current page); /profile is "My profile".
 */
export function breadcrumbsFor(role: Role, pathname: string): Crumb[] {
  const home = `/${role}`;
  if (pathname === home) return [{ label: "Dashboard" }];
  const crumbs: Crumb[] = [{ label: "Dashboard", href: home }];
  if (pathname.startsWith("/profile")) return [...crumbs, { label: "My profile" }];
  // The longest menu link the address starts with, e.g. /builder/houses for /builder/houses/123.
  const link = NAV[role].flatMap((g) => g.links)
    .filter((l) => l.href !== home && (pathname === l.href || pathname.startsWith(`${l.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (!link) return crumbs;
  if (pathname === link.href) return [...crumbs, { label: link.label }];
  return [...crumbs, { label: link.label, href: link.href }, { label: pathname.endsWith("/new") ? "New" : "Details" }];
}
