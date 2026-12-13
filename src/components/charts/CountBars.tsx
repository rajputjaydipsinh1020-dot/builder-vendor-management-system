// Horizontal bars of counts per category (e.g. users per role): one hue, sorted largest first, the name
// and the number as text on every row, so nothing depends on colour.
import { ChartCard } from "@/components/DashboardCharts";

export type CountRow = { label: string; count: number; hint?: string };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description A small ranked bar list for counts, with a meter role per bar for screen readers.
 */
export function CountBars({ title, subtitle, rows }: { title: string; subtitle: string; rows: CountRow[] }) {
  const sorted = [...rows].sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...sorted.map((r) => r.count));
  return (
    <ChartCard title={title} subtitle={subtitle}>
      {sorted.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nothing to show yet.</p>
      ) : (
        <ul className="space-y-3">
          {sorted.map((r) => (
            <li key={r.label} className="space-y-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate font-medium">{r.label}{r.hint && <span className="ml-2 text-xs font-normal text-muted-foreground">{r.hint}</span>}</span>
                <span className="font-semibold tabular-nums">{r.count}</span>
              </div>
              <div role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={r.count} aria-label={`${r.label}: ${r.count}`}
                className="h-2 overflow-hidden rounded-full bg-primary-soft">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(r.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </ChartCard>
  );
}
