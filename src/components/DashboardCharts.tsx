// Dashboard figures built from real totals only: a payment meter and an invoice status split.
// Status colours always come with a text label (legend + tooltip), never colour alone.
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatShare } from "@/lib/dashboard";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export function ChartCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <Card className="gap-5 px-5 py-5">
      <div>
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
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
 * @description Meter of the approved amount already paid: share in %, a green bar on a lighter green
 * track, and paid / outstanding amounts as text.
 */
export function PaymentProgress({ title, paid, outstanding, share }: {
  title: string;
  paid: number;
  outstanding: number;
  share: number | null;
}) {
  return (
    <ChartCard title={title} subtitle="Approved invoices only">
      {share === null ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No approved invoices yet.</p>
      ) : (
        <div className="space-y-4">
          <p className="text-4xl font-bold tracking-tight">{formatShare(share)} <span className="text-base font-medium text-muted-foreground">paid</span></p>
          <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(share * 100)} aria-label={`${formatShare(share)} of approved purchases paid`}
            className="h-3 overflow-hidden rounded-full bg-success/15">
            <div className="h-full rounded-full bg-success" style={{ width: `${share * 100}%` }} />
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div><dt className="flex items-center gap-2 text-muted-foreground"><span className="size-2.5 rounded-sm bg-success" aria-hidden />Paid</dt><dd className="mt-0.5 font-semibold">{formatMoney(paid)}</dd></div>
            <div><dt className="flex items-center gap-2 text-muted-foreground"><span className="size-2.5 rounded-sm bg-success/15 ring-1 ring-success/30" aria-hidden />Outstanding</dt><dd className="mt-0.5 font-semibold">{formatMoney(outstanding)}</dd></div>
          </dl>
        </div>
      )}
    </ChartCard>
  );
}

const PARTS = [
  { key: "approved", label: "Approved", fill: "bg-success", ink: "text-white" },
  { key: "pending", label: "Pending", fill: "bg-warning", ink: "text-foreground" }, // near-black on amber
  { key: "rejected", label: "Rejected", fill: "bg-destructive", ink: "text-white" },
] as const;

type StatusCounts = Record<(typeof PARTS)[number]["key"], number>;

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Tall segmented bar of invoices by approval status (share printed in blocks wide enough),
 * a legend with counts, per-block tooltips (hover and keyboard) and the approval rate.
 */
export function StatusSplit({ counts, approvalRate }: { counts: StatusCounts; approvalRate: number | null }) {
  const total = counts.approved + counts.pending + counts.rejected;
  const parts = PARTS.filter((p) => counts[p.key] > 0);
  return (
    <ChartCard title="Invoices by status" subtitle={`${total} ${total === 1 ? "invoice" : "invoices"} in total`}>
      {total === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No invoices yet.</p>
      ) : (
        <div className="space-y-4">
          <div className="flex h-7 gap-0.5" role="group" aria-label="Invoices by approval status">
            {parts.map((p) => {
              const share = counts[p.key] / total;
              const text = `${p.label}: ${counts[p.key]} ${counts[p.key] === 1 ? "invoice" : "invoices"} (${formatShare(share)})`;
              return (
                <Tooltip key={p.key}>
                  <TooltipTrigger asChild>
                    <span tabIndex={0} aria-label={text} style={{ width: `${share * 100}%` }}
                      className={cn("flex min-w-1 items-center rounded px-2 text-xs font-semibold outline-offset-2 transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-ring", p.fill, p.ink)}>
                      {share >= 0.12 && formatShare(share).replace(".0%", "%")}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent><strong>{counts[p.key]}</strong> {p.label.toLowerCase()} · {formatShare(share)}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {PARTS.map((p) => (
              <li key={p.key} className="flex items-center gap-2">
                <span className={cn("size-2.5 rounded-sm", p.fill)} aria-hidden />
                <span className="text-muted-foreground">{p.label}</span>
                <span className="font-semibold">{counts[p.key]}</span>
              </li>
            ))}
          </ul>
          <p className="border-t pt-3 text-sm text-muted-foreground">
            Approval rate <span className="font-semibold text-foreground">{formatShare(approvalRate)}</span> of reviewed invoices
          </p>
        </div>
      )}
    </ChartCard>
  );
}
