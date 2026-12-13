"use client";
import { Building2, FileText, HardHat, KeyRound, LayoutDashboard, Puzzle, ScanLine, Settings, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { NavGroup, NavLink } from "@/lib/nav";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AppTopBar, ROLE_LABEL } from "./AppTopBar";

const ICONS: Record<NavLink["icon"], LucideIcon> = {
  dashboard: LayoutDashboard, houses: Building2, invoices: FileText, find: ScanLine,
  users: Users, roles: ShieldCheck, modules: Puzzle, rights: KeyRound, settings: Settings,
};
const DASHBOARDS = new Set(["/admin", "/builder", "/vendor"]);
const DESKTOP = "(min-width: 1024px)";

function Brand({ role }: { role: Role }) {
  return (
    <Link href={`/${role}`} className="flex items-center gap-2.5 rounded-lg">
      <span className="grid size-10 place-items-center rounded-xl bg-linear-to-br from-primary-bright to-primary text-primary-foreground shadow-lg shadow-primary/30">
        <HardHat className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block text-sm leading-tight font-bold tracking-tight text-white">Builder–Vendor</span>
        <span className="block text-xs text-on-chrome-muted">{ROLE_LABEL[role]} panel</span>
      </span>
    </Link>
  );
}

function MenuLink({ href, label, icon, active, onNavigate }: { href: string; label: string; icon: LucideIcon; active: boolean; onNavigate?: () => void }) {
  const Icon = icon;
  return (
    <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-200",
        active
          ? "bg-white/10 font-semibold text-white before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-primary-bright"
          : "text-on-chrome hover:bg-white/5 hover:text-white",
      )}>
      <Icon className={cn("size-5 shrink-0", active ? "text-primary-bright" : "text-on-chrome-muted")} aria-hidden />
      {label}
    </Link>
  );
}

function NavLinks({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="min-h-0 flex-1 space-y-5 overflow-y-auto">
      {groups.map(({ title, links }) => (
        <div key={title} className="space-y-1">
          <p className="px-3 pb-1 text-[0.7rem] font-semibold tracking-widest text-on-chrome-muted uppercase">{title}</p>
          {links.map(({ href, label, icon }) => (
            // A dashboard link is active only on its exact page.
            <MenuLink key={href} href={href} label={label} icon={ICONS[icon]} onNavigate={onNavigate}
              active={DASHBOARDS.has(href) ? pathname === href : pathname.startsWith(href)} />
          ))}
        </div>
      ))}
    </nav>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description App frame after login, laid out like the SEPL admin: sidebar (brand + menu groups, only what
 * the role may read) and, beside it, a sticky top bar (menu toggle, breadcrumb, account menu) over the page.
 * The toggle hides / shows the sidebar on desktops and opens it as a slide-in sheet on phones and tablets.
 */
export function DashboardShell({ role, name, groups, avatar = null, children }: {
  role: Role; name: string; groups: NavGroup[]; avatar?: string | null; children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const toggle = () => (window.matchMedia(DESKTOP).matches ? setCollapsed(!collapsed) : setMobileOpen(true));

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 max-w-[85vw] gap-6 border-chrome-raised bg-chrome! p-4 text-on-chrome">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Pages of the {ROLE_LABEL[role]} panel</SheetDescription>
          <Brand role={role} />
          <NavLinks groups={groups} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <aside className={cn("sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-7 bg-chrome px-4 py-6 text-on-chrome print:hidden", !collapsed && "lg:flex")}>
        <div className="px-1"><Brand role={role} /></div>
        <NavLinks groups={groups} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopBar role={role} name={name} avatar={avatar} onToggleMenu={toggle} />
        <main id="main" tabIndex={-1} className="flex-1 p-4 outline-none md:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
