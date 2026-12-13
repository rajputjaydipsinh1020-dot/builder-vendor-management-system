import { BadgeCheck, Building2, HardHat, QrCode, ReceiptText } from "lucide-react";
import { Card } from "@/components/ui/card";

const POINTS = [
  { icon: QrCode, title: "House ID + QR", text: "Every house gets a unique ID and a printable QR code." },
  { icon: ReceiptText, title: "Itemised invoices", text: "Vendors scan the QR and submit purchases in seconds." },
  { icon: BadgeCheck, title: "Approve & track", text: "Builders approve or reject and follow every payment." },
];

function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span className="grid size-11 place-items-center rounded-xl bg-linear-to-br from-primary-bright to-primary text-primary-foreground shadow-lg shadow-primary/30">
        <HardHat className="size-6" aria-hidden />
      </span>
      <span className={light ? "text-lg font-bold text-white" : "text-lg font-bold tracking-tight"}>Builder–Vendor</span>
    </span>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description Shell of the logged-out pages (log in, register, forgot / reset / change password):
 * an indigo gradient panel with the logo and what the app does (large screens only), and the form card.
 */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-chrome-deep via-chrome to-primary p-12 text-on-chrome lg:flex" aria-label="About this app">
        {/* Soft light shapes; decorative only. */}
        <span className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-primary-bright/25 blur-3xl" aria-hidden />
        <span className="pointer-events-none absolute bottom-0 left-1/3 size-72 rounded-full bg-white/10 blur-3xl" aria-hidden />
        <div className="relative"><Logo light /></div>
        <div className="relative max-w-lg">
          <p className="flex items-center gap-2 text-sm font-semibold tracking-widest text-primary-bright uppercase">
            <Building2 className="size-4" aria-hidden />Site to settlement
          </p>
          <p className="mt-3 text-4xl leading-tight font-bold tracking-tight text-balance text-white">Houses, invoices and payments in one place.</p>
          <ul className="mt-10 grid gap-3">
            {POINTS.map(({ icon: Icon, title: pointTitle, text }) => (
              <li key={pointTitle} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15 text-white"><Icon className="size-5" aria-hidden /></span>
                <span><span className="block font-semibold text-white">{pointTitle}</span><span className="text-sm text-on-chrome">{text}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-on-chrome-muted">© {new Date().getFullYear()} Builder–Vendor. All rights reserved.</p>
      </section>

      <div className="flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <Card className="gap-0 p-6 shadow-raised sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
            <span className="mt-4 mb-6 block h-1 w-10 rounded-full bg-linear-to-r from-primary to-primary-bright" aria-hidden />
            {children}
          </Card>
        </div>
      </div>
    </main>
  );
}
