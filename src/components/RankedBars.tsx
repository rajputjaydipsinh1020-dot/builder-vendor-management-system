import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatMoney } from "@/lib/money";
import type { PurchaseSummary } from "@/lib/types";
import { Td, Th } from "./common";

export type RankedRow = {
  key: string;
  name: string;
  href?: string;
  invoices: number;
  purchases: number;
  paid: number;
  outstanding: number;
};

/** One summary-view row (numeric columns may arrive as strings) as a bar. */
export const toRankedRow = (s: PurchaseSummary, key: string, name: string, href?: string): RankedRow => ({
  key, name, href,
  invoices: Number(s.approved_invoices),
  purchases: Number(s.total_purchases),
  paid: Number(s.total_paid),
  outstanding: Number(s.outstanding),
});

function BarRow({ row, max }: { row: RankedRow; max: number }) {
  const width = max > 0 ? (row.purchases / max) * 100 : 0;
  return (
    <li className="grid grid-cols-[minmax(0,8rem)_1fr_auto] items-center gap-3 sm:grid-cols-[minmax(0,11rem)_1fr_auto]">
      <span className="truncate text-sm font-medium" title={row.name}>
        {row.href ? <Link className="link" href={row.href}>{row.name}</Link> : row.name}
      </span>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* The whole track is the hover / focus target, not only the painted bar. */}
          <span tabIndex={0} aria-label={`${row.name}: purchases ${formatMoney(row.purchases)}, paid ${formatMoney(row.paid)}, outstanding ${formatMoney(row.outstanding)}`}
            className="group/bar flex h-7 items-center rounded outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring">
            <span className="h-5 min-w-0.5 rounded-r-[4px] bg-info transition-[filter] group-hover/bar:brightness-110" style={{ width: `${width}%` }} />
          </span>
        </TooltipTrigger>
        <TooltipContent className="flex-col items-start gap-0.5">
          <strong className="text-sm">{formatMoney(row.purchases)}</strong>
          <span>Paid {formatMoney(row.paid)} · Outstanding {formatMoney(row.outstanding)}</span>
          <span>{row.invoices} approved {row.invoices === 1 ? "invoice" : "invoices"}</span>
        </TooltipContent>
      </Tooltip>
      <span className="text-right text-sm font-semibold tabular-nums">{formatMoney(row.purchases)}</span>
    </li>
  );
}

function RankedCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="gap-5 px-5 py-5">
      <div>
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">Approved invoices, largest first</p>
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
 * @description Ranked horizontal bars (largest first, one hue) of approved purchases per house or vendor,
 * with tooltips and a "View as table" fallback holding every figure. rows = undefined means the data could not load.
 */
export function RankedBars({ title, nameLabel, rows }: { title: string; nameLabel: string; rows: RankedRow[] | undefined }) {
  if (!rows) return <RankedCard title={title}><p role="alert" className="py-6 text-center text-sm text-danger-ink">Could not load these figures. Reload the page to try again.</p></RankedCard>;
  const max = Math.max(0, ...rows.map((r) => r.purchases));
  return (
    <RankedCard title={title}>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No approved invoices yet.</p>
      ) : (
        <>
          <ol className="space-y-2.5">{rows.map((row) => <BarRow key={row.key} row={row} max={max} />)}</ol>
          <details className="group/table border-t pt-3">
            <summary className="link w-fit cursor-pointer text-sm">View as table</summary>
            <div className="mt-3 overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow><Th>{nameLabel}</Th><Th className="text-right">Invoices</Th><Th className="text-right">Purchases</Th><Th className="text-right">Paid</Th><Th className="text-right">Outstanding</Th></TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.key}>
                      <Td>{r.name}</Td><Td className="num">{r.invoices}</Td><Td className="num font-semibold">{formatMoney(r.purchases)}</Td>
                      <Td className="num">{formatMoney(r.paid)}</Td><Td className="num">{formatMoney(r.outstanding)}</Td>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </details>
        </>
      )}
    </RankedCard>
  );
}
