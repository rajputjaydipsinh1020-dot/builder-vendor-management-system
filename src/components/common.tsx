// Small presentational pieces used on many pages, built on shadcn/ui.
import { HardHat, Inbox, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { TableCell, TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { InvoiceStatus, PaymentStatus } from "@/lib/types";

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm break-words text-muted-foreground">{subtitle}</p>}
        <span className="mt-3 block h-1 w-12 rounded-full bg-linear-to-r from-primary to-primary-bright" aria-hidden />
      </div>
      {children && <div className="flex flex-wrap gap-2 print:hidden">{children}</div>}
    </div>
  );
}

// Icon tile + top accent bar for each StatCard tone (theme tokens only).
const STAT_TONES = {
  neutral: { tile: "bg-secondary text-secondary-foreground", bar: "bg-input" },
  primary: { tile: "bg-primary-soft text-primary-ink", bar: "bg-primary" },
  success: { tile: "bg-success-soft text-success-ink ring-1 ring-success/15", bar: "bg-success" },
  warning: { tile: "bg-warning-soft text-warning-ink ring-1 ring-warning/25", bar: "bg-warning" },
  danger: { tile: "bg-danger-soft text-danger-ink ring-1 ring-destructive/15", bar: "bg-destructive" },
};

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Number card with icon and tone; optional hint line under the value (e.g. an amount or "not in the totals").
 */
export function StatCard({ label, value, icon: Icon, tone = "neutral", hint }: {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  tone?: keyof typeof STAT_TONES;
  hint?: string;
}) {
  const style = STAT_TONES[tone];
  return (
    <Card className="relative h-full flex-row items-start gap-4 px-5 py-5 transition-[box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:shadow-raised motion-reduce:hover:translate-y-0">
      <span className={cn("absolute inset-x-0 top-0 h-1", style.bar)} aria-hidden />
      {Icon && (
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", style.tile)}>
          <Icon className="size-5" aria-hidden />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
        <p className="mt-1 text-2xl font-bold tracking-tight break-words">{value}</p>
        {hint && <p className="hint mt-1">{hint}</p>}
      </div>
    </Card>
  );
}

const COLORS: Record<InvoiceStatus | PaymentStatus, string> = {
  pending: "bg-warning-soft text-warning-ink border-warning/40",
  approved: "bg-success-soft text-success-ink border-success/30",
  rejected: "bg-danger-soft text-danger-ink border-destructive/25",
  paid: "bg-success-soft text-success-ink border-success/30",
  partially_paid: "bg-info-soft text-info-ink border-info/25",
  unpaid: "bg-secondary text-secondary-foreground border-input",
};

const LABELS: Record<InvoiceStatus | PaymentStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  paid: "Fully paid",
  partially_paid: "Partially paid",
  unpaid: "Unpaid",
};

/** Approval or payment status pill. The text label means colour is never the only cue. */
export function StatusBadge({ value }: { value: InvoiceStatus | PaymentStatus }) {
  return (
    <Badge variant="outline" className={cn("h-6 gap-1.5 px-2.5 font-semibold", COLORS[value])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {LABELS[value]}
    </Badge>
  );
}

/** Active / Inactive pill for roles, modules, rights and users (the text keeps colour from being the only cue). */
export function ActiveBadge({ status }: { status: "active" | "inactive" }) {
  const active = status === "active";
  return (
    <Badge variant="outline" className={cn("h-6 gap-1.5 px-2.5 font-semibold", active ? "border-success/30 bg-success-soft text-success-ink" : "border-input bg-secondary text-secondary-foreground")}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {active ? "Active" : "Inactive"}
    </Badge>
  );
}

export function EmptyState({ children, icon: Icon = Inbox, action }: {
  children: React.ReactNode;
  icon?: LucideIcon;
  action?: React.ReactNode;
}) {
  return (
    <Card className="items-center gap-4 border-2 border-dashed border-border bg-card/60 px-6 py-12 text-center shadow-none ring-0">
      <span className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary-ink">
        <Icon className="size-7" aria-hidden />
      </span>
      <p className="max-w-sm text-sm text-muted-foreground">{children}</p>
      {action}
    </Card>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Page loading state, centred in the space it fills (the content area, or the whole
 * screen with fullScreen). Announced to screen readers; the spinner stops with reduced motion.
 */
export function Loading({ label = "Loading…", fullScreen = false, compact = false }: { label?: string; fullScreen?: boolean; compact?: boolean }) {
  return (
    <div role="status" aria-live="polite" className={cn("grid place-items-center p-8", fullScreen ? "min-h-dvh" : compact ? "py-10" : "min-h-[60dvh]")}>
      <div className="flex flex-col items-center gap-4">
        <span className="relative grid size-14 place-items-center">
          <span className="absolute inset-0 animate-spin rounded-full border-4 border-primary-soft border-t-primary motion-reduce:animate-none" aria-hidden />
          <HardHat className="size-6 text-primary" aria-hidden />
        </span>
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description A card with a title bar, used for page sections (products, payments, review…).
 */
export function SectionCard({ title, icon: Icon, aside, className, children }: {
  title: string;
  icon?: LucideIcon;
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn("gap-0 py-0", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3.5 sm:px-5">
        <h2 className="flex items-center gap-2.5 text-base font-semibold">
          {Icon && (
            <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary-ink">
              <Icon className="size-4" aria-hidden />
            </span>
          )}
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </Card>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Table header cell in the app's style (small caps on a muted band).
 */
export function Th({ className, ...props }: React.ComponentProps<typeof TableHead>) {
  return <TableHead className={cn("h-11 bg-muted/70 px-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase", className)} {...props} />;
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Table body cell with the app's padding.
 */
export function Td({ className, ...props }: React.ComponentProps<typeof TableCell>) {
  return <TableCell className={cn("px-4 py-3", className)} {...props} />;
}
