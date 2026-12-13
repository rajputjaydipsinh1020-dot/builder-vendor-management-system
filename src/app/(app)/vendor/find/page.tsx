import Form from "next/form";
import { Suspense } from "react";
import { ArrowRight, Building2, CircleAlert, FilePlus2, MapPin, Search } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loading, PageHeader } from "@/components/common";
import { FormDrawer } from "@/components/FormDrawer";
import { InvoiceForm } from "@/components/InvoiceForm";
import { QrScanner } from "@/components/QrScanner";
import { SubmitButton } from "@/components/SubmitButton";
import { can, requireAccess } from "@/lib/permissions";
import { findHouse, type FoundHouse } from "@/lib/find-house";

function HouseFound({ house, openInvoice, canInvoice }: { house: FoundHouse; openInvoice: boolean; canInvoice: boolean }) {
  return (
    <Card className="flex-col gap-4 px-4 ring-primary sm:flex-row sm:items-center sm:px-5">
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-ink">
        <Building2 className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="code text-link">{house.house_code}</p>
        <p className="text-lg font-semibold">{house.name}</p>
        <p className="flex gap-1 text-sm text-muted-foreground"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />{house.address}</p>
        <p className="text-sm text-muted-foreground">Builder: {house.builder_name}</p>
      </div>
      {canInvoice && <FormDrawer title="New invoice" description={`${house.name} (${house.house_code}) · ${house.builder_name}`} icon={<FilePlus2 />}
        trigger={<Button size="lg">Create invoice<ArrowRight aria-hidden /></Button>} openParam={{ name: "new", open: openInvoice }}>
        <InvoiceForm houseCode={house.house_code} houseName={house.name} />
      </FormDrawer>}
    </Card>
  );
}

/** The lookup result; it suspends on its own so only this part shows a loader while searching. */
async function HouseResult({ code, openNew }: { code: string; openNew: boolean }) {
  const [house, canInvoice] = await Promise.all([findHouse(code), can("Invoices", "create")]);
  if (!house) {
    return (
      <Alert variant="destructive" className="border-destructive/25 bg-danger-soft text-danger-ink">
        <CircleAlert aria-hidden />
        <AlertDescription className="text-danger-ink">No house found for “{code}”. Check the House ID and try again.</AlertDescription>
      </Alert>
    );
  }
  return <HouseFound house={house} openInvoice={openNew} canInvoice={canInvoice} />;
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Find a house by typed ID, QR scan or a scanned QR link (?code=); shows the house and
 * "Create invoice", which opens the invoice form in a drawer (also opened by ?new=1).
 */
export default async function FindHousePage({ searchParams }: { searchParams: Promise<{ code?: string; new?: string }> }) {
  await requireAccess("vendor", "Houses");
  const { code = "", new: openNew } = await searchParams;

  return (
    <>
      <PageHeader title="Find a house" subtitle="Type the House ID or scan the house QR code." />
      <div className="max-w-2xl space-y-5">
        <Card className="gap-5 px-4 sm:px-5">
          {/* A GET form: submitting puts ?code=... in the URL without reloading the page. */}
          <Form action="/vendor/find" className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="grid flex-1 gap-2">
              <Label htmlFor="house-code">House ID</Label>
              <Input key={code} id="house-code" className="font-mono uppercase" name="code" placeholder="HSE-1A2B3C4D" autoComplete="off" required defaultValue={code} />
            </div>
            <SubmitButton variant="outline" pendingText="Searching…"><Search aria-hidden />Search</SubmitButton>
          </Form>
          <div className="flex items-center gap-3 text-xs font-medium tracking-wide text-muted-foreground uppercase" aria-hidden>
            <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
          </div>
          <QrScanner />
        </Card>

        {code && (
          <Suspense key={code} fallback={<Loading label="Finding the house…" compact />}>
            <HouseResult code={code} openNew={openNew === "1"} />
          </Suspense>
        )}
      </div>
    </>
  );
}
