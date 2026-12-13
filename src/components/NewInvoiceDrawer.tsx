"use client";
import { ArrowLeftRight, Building2, FilePlus2, LoaderCircle, MapPin, Plus, Search } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { findHouseByCode } from "@/lib/api-client";
import { parseHouseCode } from "@/lib/house-code";
import type { FormState, FoundHouse } from "@/lib/types";
import { FormDrawer } from "./FormDrawer";
import { FormMessage } from "./FormMessage";
import { InvoiceForm } from "./InvoiceForm";
import { QrScanner } from "./QrScanner";
import { SubmitButton } from "./SubmitButton";

/** A typed House ID (form), a scanned one (string), or null to start again. */
async function lookup(_prev: FormState, input: FormData | string | null): Promise<FormState> {
  if (input === null) return {};
  const typed = (typeof input === "string" ? input : String(input.get("code") ?? "")).trim();
  const code = parseHouseCode(typed);
  if (!code) return { error: "A House ID looks like HSE-1A2B3C4D.", values: { code: typed } };
  const result = await findHouseByCode(code);
  return result.error ? { ...result, values: { code: typed } } : result;
}

function HouseLookup({ state, pending, formAction, onScan }: {
  state: FormState;
  pending: boolean;
  formAction: (formData: FormData) => void;
  onScan: (code: string) => void;
}) {
  return (
    <div className="space-y-5">
      <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="grid flex-1 gap-2">
          <Label htmlFor="new-invoice-house">House ID</Label>
          <Input id="new-invoice-house" className="font-mono uppercase" name="code" placeholder="HSE-1A2B3C4D"
            autoComplete="off" required defaultValue={state.values?.code} />
        </div>
        <SubmitButton pendingText="Searching…"><Search aria-hidden />Find house</SubmitButton>
      </form>
      <FormMessage state={state} />
      {pending && (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />Looking up the house…
        </p>
      )}
      <div className="flex items-center gap-3 text-xs font-medium tracking-wide text-muted-foreground uppercase" aria-hidden>
        <span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" />
      </div>
      <QrScanner onCode={onScan} />
    </div>
  );
}

function SelectedHouse({ house, onChange }: { house: FoundHouse; onChange: () => void }) {
  return (
    <div className="flex flex-wrap items-start gap-3 rounded-xl border bg-card p-4 shadow-card">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-ink">
        <Building2 className="size-5" aria-hidden />
      </span>
      <div className="min-w-48 flex-1">
        <p className="code text-link">{house.house_code}</p>
        <p className="font-semibold">{house.name}</p>
        <p className="flex gap-1 text-sm text-muted-foreground"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />{house.address}</p>
        <p className="text-sm text-muted-foreground">Builder: {house.builder_name}</p>
      </div>
      <Button type="button" variant="outline" onClick={onChange}><ArrowLeftRight aria-hidden />Change house</Button>
    </div>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description "New invoice" button + drawer for the vendor: step 1 finds the house (typed House ID or
 * QR scan, via GET /api/houses/by-code/:code), step 2 shows the invoice form for it, without leaving the page.
 */
export function NewInvoiceDrawer({ size }: { size?: "default" | "lg" }) {
  const [open, setOpen] = useState(false);
  const [state, dispatch, pending] = useActionState(lookup, {});
  const reset = () => startTransition(() => dispatch(null));

  function change(next: boolean) {
    setOpen(next);
    if (!next) reset(); // the next "New invoice" starts with the house search again
  }

  return (
    <FormDrawer title="New invoice" icon={<FilePlus2 />} open={open} onOpenChange={change}
      description={state.house ? "Add the products and the payment status." : "Find the house: type its House ID or scan its QR code."}
      trigger={<Button size={size}><Plus aria-hidden />New invoice</Button>}>
      {state.house ? (
        <div className="flex flex-1 flex-col gap-5">
          <SelectedHouse house={state.house} onChange={reset} />
          <InvoiceForm houseCode={state.house.house_code} houseName={state.house.name} />
        </div>
      ) : (
        <HouseLookup state={state} pending={pending} formAction={dispatch}
          onScan={(code) => startTransition(() => dispatch(code))} />
      )}
    </FormDrawer>
  );
}
