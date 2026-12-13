// Column chart of approved invoice value per month (one series, one hue → no legend). Each column has
// a tooltip (hover + keyboard) and the numbers are also in a screen-reader table.
import { ChartCard } from "@/components/DashboardCharts";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatMoney } from "@/lib/money";
import type { MonthPoint } from "@/lib/queries";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description "Approved value by month" for the last 6 months: thin columns from a shared baseline with
 * rounded tops, the month under each and the highest value labelled; null data = a short notice.
 */
export function MonthlyBars({ title = "Approved value by month", points }: { title?: string; points: MonthPoint[] | null }) {
  const max = Math.max(0, ...(points ?? []).map((p) => p.approved));
  return (
    <ChartCard title={title} subtitle="Last 6 months · approved invoices">
      {!points ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Monthly figures are not available yet.</p>
      ) : max === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No approved invoices in the last 6 months.</p>
      ) : (
        <>
          <div className="flex h-44 items-end gap-3 border-b border-border px-1" aria-hidden>
            {points.map((p) => (
              <div key={p.month} className="flex h-full flex-1 flex-col justify-end">
                {p.approved === max && <span className="mb-1 truncate text-center text-xs font-semibold">{formatMoney(p.approved)}</span>}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={-1} style={{ height: `${Math.max((p.approved / max) * 100, p.approved > 0 ? 3 : 0)}%` }}
                      className="mx-auto block w-full max-w-10 rounded-t bg-primary transition-[filter] hover:brightness-110" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <strong>{p.label}</strong> · {formatMoney(p.approved)} approved · {formatMoney(p.paid)} paid · {p.invoices} {p.invoices === 1 ? "invoice" : "invoices"}
                  </TooltipContent>
                </Tooltip>
              </div>
            ))}
          </div>
          <div className="-mt-3 flex gap-3 px-1 text-xs text-muted-foreground" aria-hidden>
            {points.map((p) => <span key={p.month} className="flex-1 text-center">{p.label}</span>)}
          </div>
          <table className="sr-only">
            <caption>{title}</caption>
            <thead><tr><th>Month</th><th>Approved</th><th>Paid</th><th>Invoices</th></tr></thead>
            <tbody>{points.map((p) => <tr key={p.month}><td>{p.label}</td><td>{formatMoney(p.approved)}</td><td>{formatMoney(p.paid)}</td><td>{p.invoices}</td></tr>)}</tbody>
          </table>
        </>
      )}
    </ChartCard>
  );
}
