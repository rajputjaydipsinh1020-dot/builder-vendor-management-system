"use client";
import { Building2, FileText, HardHat, KeyRound, LayoutDashboard, LogOut, Menu, Puzzle, ScanLine, Settings, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { logout } from "@/lib/api-client";
import type { NavGroup, NavLink } from "@/lib/nav";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<NavLink["icon"], LucideIcon> = {
  dashboard: LayoutDashboard, houses: Building2, invoices: FileText, find: ScanLine,
  users: Users, roles: ShieldCheck, modules: Puzzle, rights: KeyRound,
};

const SETTINGS_HREF = "/admin/settings";

function Brand({ role }: { role: Role }) {
  return (
    <Link href={`/${role}`} className="flex items-center gap-2.5 rounded-lg">
      <span className="grid size-10 place-items-center rounded-xl bg-linear-to-br from-primary-bright to-primary text-primary-foreground shadow-lg shadow-primary/30">
        <HardHat className="size-5" aria-hidden />
      </span>
      <span>
        <span className="block text-sm leading-tight font-bold tracking-tight text-white">Builder–Vendor</span>
        <span className="block text-xs text-on-chrome-muted capitalize">{role} panel</span>
      </span>
    </Link>
  );
}

const DASHBOARDS = new Set(["/admin", "/builder", "/vendor"]);

function NavLinks({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const showTitles = groups.length > 1;
  return (
    <nav aria-label="Main" className="min-h-0 space-y-4 overflow-y-auto">
      {groups.map(({ title, links }) => (
        <div key={title} className="space-y-1">
          <p className="px-3 pb-1 text-[0.7rem] font-semibold tracking-widest text-on-chrome-muted uppercase">{showTitles ? title : "Menu"}</p>
          {links.map(({ href, label, icon }) => {
            const Icon = ICONS[icon];
            // A dashboard link is active only on its exact page.
            const active = DASHBOARDS.has(href) ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-200",
                  active
                    ? "bg-white/10 font-semibold text-white ring-1 ring-white/10 before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-primary-bright"
                    : "text-on-chrome hover:bg-white/5 hover:text-white",
                )}>
                <Icon className={cn("size-5 shrink-0", active ? "text-primary-bright" : "text-on-chrome-muted")} aria-hidden />
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** Pinned to the bottom of the sidebar: the dashboard settings link (super admin), then the user card. */
function UserBlock({ role, name, avatar, settings, onNavigate }: {
  role: Role; name: string; avatar: string | null; settings: boolean; onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = pathname.startsWith(SETTINGS_HREF);
  return (
    <div className="mt-auto space-y-3">
      {settings && (
        <Link href={SETTINGS_HREF} onClick={onNavigate} aria-current={active ? "page" : undefined}
          className={cn("flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-200",
            active ? "bg-white/10 font-semibold text-white ring-1 ring-white/10" : "text-on-chrome hover:bg-white/5 hover:text-white")}>
          <Settings className="size-5 shrink-0 text-on-chrome-muted" aria-hidden />Dashboard settings
        </Link>
      )}
      <div className="rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="flex items-center gap-3">
        <Avatar className="size-9 shrink-0">
          {avatar && <AvatarImage src={avatar} alt="" />}
          <AvatarFallback className="bg-linear-to-br from-primary-bright to-primary text-sm font-semibold text-primary-foreground uppercase">
            {name.trim().charAt(0) || "?"}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white" title={name}>{name}</p>
          <p className="text-xs text-on-chrome-muted capitalize">{role}</p>
        </div>
      </div>
      <form action={logout}>
        <Button type="submit" variant="ghost" className="mt-2 h-10 w-full justify-start gap-3 px-2 text-on-chrome hover:bg-white/10 hover:text-white">
          <LogOut className="size-5" aria-hidden />
          Log out
        </Button>
      </form>
      </div>
    </div>
  );
}

/** Sidebar on large screens, slide-in sheet menu on phones and tablets. */
export function DashboardShell({ role, name, groups, avatar = null, settings = false, children }: {
  role: Role; name: string; groups: NavGroup[]; avatar?: string | null; settings?: boolean; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-dvh lg:flex">
      <a href="#main" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 bg-linear-to-r from-chrome-deep to-chrome px-4 py-3 text-on-chrome shadow-raised lg:hidden print:hidden">
        <Brand role={role} />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="size-11 border-white/15 bg-white/5 text-on-chrome hover:bg-white/10 hover:text-white" aria-label="Open menu">
              <Menu className="size-5" aria-hidden />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 max-w-[85vw] gap-6 border-chrome-raised bg-blueprint p-4 text-on-chrome [background-color:var(--chrome)]">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Pages of the {role} panel</SheetDescription>
            <Brand role={role} />
            <NavLinks groups={groups} onNavigate={() => setOpen(false)} />
            <UserBlock role={role} name={name} avatar={avatar} settings={settings} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      <aside className="sticky top-0 hidden h-dvh w-68 shrink-0 flex-col gap-7 bg-chrome bg-blueprint px-4 py-6 text-on-chrome lg:flex print:hidden">
        <div className="px-1"><Brand role={role} /></div>
        <NavLinks groups={groups} />
        <UserBlock role={role} name={name} avatar={avatar} settings={settings} />
      </aside>

      <main id="main" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
