"use client";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export type RowAction = {
  label: string;
  icon: LucideIcon;
  /** A link (e.g. view the detail page) … */
  href?: string;
  /** … or a click (open a drawer / confirm dialog). */
  onClick?: () => void;
  destructive?: boolean;
  /** Shown greyed out with this reason in its tooltip (e.g. "Has invoices") instead of being hidden. */
  disabledReason?: string;
};

function ActionButton({ action, name }: { action: RowAction; name: string }) {
  const { label, icon: Icon, href, onClick, destructive, disabledReason } = action;
  const icon = <Icon className={cn("size-4", destructive && !disabledReason && "text-destructive")} aria-hidden />;
  const aria = `${label} ${name}${disabledReason ? ` (${disabledReason})` : ""}`;
  const button = href && !disabledReason ? (
    <Button asChild variant="ghost" size="icon" aria-label={aria}><Link href={href}>{icon}</Link></Button>
  ) : (
    <Button type="button" variant="ghost" size="icon" aria-label={aria} disabled={!!disabledReason}
      className={cn(destructive && "hover:bg-destructive/10")} onClick={onClick}>{icon}</Button>
  );
  return (
    <Tooltip>
      {/* A disabled button gets no pointer events, so the span carries the tooltip for it. */}
      <TooltipTrigger asChild>{disabledReason ? <span tabIndex={0}>{button}</span> : button}</TooltipTrigger>
      <TooltipContent>{disabledReason ? `${label}: ${disabledReason}` : label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description The icon buttons of a table's Action column (View, Edit, Reset password, Delete …), each with
 * a tooltip and an accessible name. Callers pass only the actions the role has the right for (missing
 * right = no icon); an action the row cannot use is greyed out and its tooltip says why.
 */
export function RowActions({ name, actions }: { name: string; actions: RowAction[] }) {
  if (actions.length === 0) return null;
  return (
    <div className="flex items-center justify-center gap-0.5">
      {actions.map((a) => <ActionButton key={a.label} action={a} name={name} />)}
    </div>
  );
}

/** Column settings shared by every Action column: centred header and icons, room for three icons, no row click. */
export const ACTION_COLUMN = { name: "Action", center: true, button: true, width: "160px" } as const;
