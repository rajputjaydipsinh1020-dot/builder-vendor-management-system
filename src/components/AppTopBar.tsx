"use client";
import { ChevronDown, LogOut, PanelLeft, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { logout } from "@/lib/api-client";
import { breadcrumbsFor } from "@/lib/nav";
import type { Role } from "@/lib/types";

export const ROLE_LABEL: Record<Role, string> = { admin: "Super admin", builder: "Builder", vendor: "Vendor" };

function Crumbs({ role }: { role: Role }) {
  const crumbs = breadcrumbsFor(role, usePathname());
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {crumbs.map((crumb, i) => (
          <Fragment key={`${crumb.label}-${i}`}>
            {i > 0 && <BreadcrumbSeparator />}
            {/* On phones only the current page is shown. */}
            <BreadcrumbItem className={crumb.href ? "hidden truncate sm:inline-flex" : "truncate"}>
              {crumb.href ? <BreadcrumbLink asChild><Link href={crumb.href}>{crumb.label}</Link></BreadcrumbLink> : <BreadcrumbPage>{crumb.label}</BreadcrumbPage>}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function UserMenu({ role, name, avatar }: { role: Role; name: string; avatar: string | null }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-10 gap-2 px-2" aria-label={`Account menu of ${name}`}>
          <Avatar className="size-8">
            {avatar && <AvatarImage src={avatar} alt="" />}
            <AvatarFallback className="bg-primary text-sm font-semibold text-primary-foreground uppercase">{name.trim().charAt(0) || "?"}</AvatarFallback>
          </Avatar>
          <span className="hidden max-w-40 truncate text-sm font-medium sm:inline">{name}</span>
          <ChevronDown className="hidden size-4 text-muted-foreground sm:inline" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium text-foreground">{name}</p>
          <p className="text-xs text-muted-foreground">{ROLE_LABEL[role]}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/profile"><UserRound aria-hidden />My profile</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void logout()}><LogOut aria-hidden />Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Sticky top bar above every page after login (SEPL admin layout): sidebar toggle, breadcrumb
 * (Dashboard › Users › Details) and the account menu (My profile, Log out) on the right.
 */
export function AppTopBar({ role, name, avatar, onToggleMenu }: { role: Role; name: string; avatar: string | null; onToggleMenu: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 print:hidden">
      <Button variant="ghost" size="icon" className="-ml-1" aria-label="Show or hide the menu" onClick={onToggleMenu}>
        <PanelLeft className="size-5" aria-hidden />
      </Button>
      <Separator orientation="vertical" className="mr-1 data-vertical:h-4 data-vertical:self-center" />
      <Crumbs role={role} />
      <div className="ml-auto"><UserMenu role={role} name={name} avatar={avatar} /></div>
    </header>
  );
}
