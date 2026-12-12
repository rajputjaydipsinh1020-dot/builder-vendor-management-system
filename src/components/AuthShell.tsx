import { CircleCheck, HardHat } from "lucide-react";
import { Card } from "@/components/ui/card";

const POINTS = [
  "Unique House ID and QR code for every house",
  "Vendors scan the QR and submit itemised invoices",
  "Builders approve or reject, with full payment history",
];

export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-chrome bg-blueprint p-12 text-on-chrome lg:flex" aria-label="About this app">
        {/* Warm glow behind the headline; decorative only. */}
        <span className="pointer-events-none absolute -top-32 -right-32 size-96 rounded-full bg-primary-bright/15 blur-3xl" aria-hidden />
        <span className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-info/20 blur-3xl" aria-hidden />
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-linear-to-br from-primary-bright to-primary text-primary-foreground shadow-lg shadow-primary/30">
            <HardHat className="size-6" aria-hidden />
          </span>
          <span className="text-lg font-bold text-white">Builder–Vendor</span>
        </div>
        <div className="relative max-w-md">
          <p className="text-sm font-semibold tracking-widest text-primary-bright uppercase">Site to settlement</p>
          <p className="mt-3 text-4xl leading-tight font-bold tracking-tight text-balance text-white">Houses, invoices and payments in one place.</p>
          <ul className="mt-10 space-y-3">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-bright/15 text-primary-bright">
                  <CircleCheck className="size-5" aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-on-chrome-muted">Built for builders and material suppliers.</p>
      </section>

      <div className="flex items-center justify-center bg-background p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-linear-to-br from-primary-bright to-primary text-primary-foreground shadow-md shadow-primary/30">
              <HardHat className="size-5" aria-hidden />
            </span>
            <span className="font-bold tracking-tight">Builder–Vendor</span>
          </div>
          <Card className="gap-0 p-6 shadow-raised sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <span className="mt-3 mb-6 block h-1 w-10 rounded-full bg-linear-to-r from-primary to-primary-bright" aria-hidden />
            {children}
          </Card>
        </div>
      </div>
    </main>
  );
}
