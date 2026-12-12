// The dashboard's lead panel: greeting, the one headline figure and quick actions.

const TODAY = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Navy "blueprint" banner with the user's first name, today's date, the dashboard's single
 * hero figure (≥ 48px, proportional digits), supporting facts and action buttons.
 */
export function DashboardHero({ name, figureLabel, figure, facts, children }: {
  name: string;
  figureLabel: string;
  figure: string;
  /** Short supporting lines under the figure, e.g. "3 approved invoices". */
  facts: string[];
  /** Action buttons. */
  children?: React.ReactNode;
}) {
  const firstName = name.trim().split(/\s+/)[0] || "there";
  return (
    <section className="relative mb-6 overflow-hidden rounded-2xl bg-chrome bg-blueprint px-6 py-7 text-on-chrome shadow-raised sm:px-8">
      <span className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-primary-bright/15 blur-3xl" aria-hidden />
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="text-sm text-on-chrome-muted">{TODAY.format(new Date())}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">Welcome back, {firstName}</h1>
          <p className="mt-6 text-xs font-semibold tracking-widest text-primary-bright uppercase">{figureLabel}</p>
          <p className="mt-1 text-5xl font-bold tracking-tight break-words text-white">{figure}</p>
          {facts.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-on-chrome">
              {facts.map((fact) => (
                <li key={fact} className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-primary-bright" aria-hidden />{fact}
                </li>
              ))}
            </ul>
          )}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </section>
  );
}
