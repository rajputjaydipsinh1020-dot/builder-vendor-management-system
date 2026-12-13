import { Download, FileText, IndianRupee, MapPin, Receipt, StickyNote, Wallet } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader, StatCard } from "@/components/common";
import { InvoiceList } from "@/components/InvoiceList";
import { PrintButton } from "@/components/PrintButton";
import { can, requireAccess } from "@/lib/permissions";
import { getHouse } from "@/lib/get-house";
import { houseQrLink } from "@/lib/house-code";
import { formatMoney } from "@/lib/money";
import { getHouseSummary, getInvoices } from "@/lib/queries";
import type { House, PurchaseSummary } from "@/lib/types";

/** The site address this request came in on, e.g. https://app.example.com */
async function requestOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function QrCard({ house, qr, canExport, canPrint }: { house: House; qr: string; canExport: boolean; canPrint: boolean }) {
  return (
    <Card className="items-center p-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- a data: URL generated on the server, nothing to optimise */}
      <img src={qr} alt={`QR code for house ${house.house_code}`} width={256} height={256} className="mx-auto aspect-square w-64 max-w-full" />
      <div>
        <p className="font-mono text-xl font-semibold tracking-tight">{house.house_code}</p>
        <p className="text-sm text-muted-foreground">{house.name}</p>
        <p className="hint mt-2 print:hidden">Vendors scan this with the app or any phone camera.</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2 print:hidden">
        {canExport && <Button asChild><a href={qr} download={`${house.house_code}.png`}><Download aria-hidden />Download QR</a></Button>}
        {canPrint && <PrintButton />}
      </div>
    </Card>
  );
}

function HouseFacts({ house }: { house: House }) {
  return (
    <Card className="gap-0 py-0">
      <dl className="divide-y">
        <div className="flex gap-3 p-4 sm:p-5">
          <MapPin className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
          <div><dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Address</dt><dd className="mt-1">{house.address}</dd></div>
        </div>
        {house.notes && (
          <div className="flex gap-3 p-4 sm:p-5">
            <StickyNote className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
            <div><dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Notes</dt><dd className="mt-1 whitespace-pre-line">{house.notes}</dd></div>
          </div>
        )}
      </dl>
    </Card>
  );
}

function HouseTotals({ summary }: { summary: PurchaseSummary | null }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <StatCard label="Purchases" value={formatMoney(summary?.total_purchases ?? 0)} icon={Receipt} tone="primary" hint="Approved invoices" />
      <StatCard label="Paid" value={formatMoney(summary?.total_paid ?? 0)} icon={IndianRupee} tone="success" />
      <StatCard label="Outstanding" value={formatMoney(summary?.outstanding ?? 0)} icon={Wallet} tone="danger" />
    </div>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description One house, view only: QR code (a link that opens "Find a house" for it) with download /
 * print by right, details, approved totals and its invoices. Edit and delete live in the houses table.
 */
export default async function HousePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAccess("builder", "Houses");
  const [{ id }, canExport, canPrint, canSeeInvoices] = await Promise.all([
    params, can("Houses", "export"), can("Houses", "print"), can("Invoices", "read"),
  ]);
  const house = await getHouse(id);
  const [summary, invoices, origin] = await Promise.all([getHouseSummary(house.id), getInvoices({ house: house.id }), requestOrigin()]);

  // Generated on demand from the database value, so there is no image file to store or keep in sync.
  const qr = await QRCode.toDataURL(houseQrLink(origin, house.house_code), { width: 512, margin: 2, errorCorrectionLevel: "M" });

  return (
    <>
      <PageHeader title={house.name} subtitle={house.house_code} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <QrCard house={house} qr={qr} canExport={canExport} canPrint={canPrint} />
        <div className="space-y-6 print:hidden">
          <HouseFacts house={house} />
          <HouseTotals summary={summary} />
        </div>
      </div>

      {canSeeInvoices && <section className="mt-8 print:hidden">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold"><FileText className="size-5 text-link" aria-hidden />Invoices for this house</h2>
          {invoices.length > 0 && <Button asChild variant="ghost" size="sm"><Link href={`/builder/invoices?house=${house.id}`}>Filter and search</Link></Button>}
        </div>
        <InvoiceList invoices={invoices} role="builder" compact />
      </section>}

    </>
  );
}
