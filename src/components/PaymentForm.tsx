"use client";
import { Banknote } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { recordPayment } from "@/lib/api-client";
import { formatMoney } from "@/lib/money";
import type { FormState } from "@/lib/types";
import { DrawerActions, FormDrawer } from "./FormDrawer";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Vendor records a later payment: a card with the outstanding balance and a button that
 * opens the payment form in a drawer; after a successful save the drawer closes and the page refreshes.
 */
export function PaymentForm({ invoiceId, outstanding, canPay }: { invoiceId: string; outstanding: number; canPay: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await recordPayment(invoiceId, prev, formData);
    if (!result.error) {
      setOpen(false);
      router.refresh(); // show the new balance
    }
    return result;
  }, {});

  if (!canPay) return <FormMessage state={{ success: state.success }} />;

  return (
    <Card className="flex-row flex-wrap items-center gap-4 px-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-success-soft text-success-ink ring-1 ring-success/15">
        <Banknote className="size-5" aria-hidden />
      </span>
      <div className="min-w-48 flex-1">
        <p className="text-sm text-muted-foreground">Outstanding balance</p>
        <p className="text-xl font-semibold tracking-tight">{formatMoney(outstanding)}</p>
      </div>
      <FormDrawer title="Record a payment" description={`Outstanding ${formatMoney(outstanding)}`} icon={<Banknote />}
        open={open} onOpenChange={setOpen} trigger={<Button size="lg" className="w-full sm:w-auto"><Banknote aria-hidden />Record payment</Button>}>
        <form action={formAction} className="flex flex-1 flex-col gap-5">
          <FormMessage state={state.error ? state : {}} />
          <div className="grid gap-2">
            <Label htmlFor="pay-amount">Amount received</Label>
            <Input id="pay-amount" className="font-mono tabular-nums" name="amount" type="number" inputMode="decimal" min="0.01" max={outstanding} step="0.01" required defaultValue={state.values?.amount} />
            <span className="hint">Up to {formatMoney(outstanding)}.</span>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pay-note">Note (optional)</Label>
            <Input id="pay-note" name="note" maxLength={200} placeholder="Cash, UPI, cheque no." defaultValue={state.values?.note} />
          </div>
          <DrawerActions><SubmitButton>Record payment</SubmitButton></DrawerActions>
        </form>
      </FormDrawer>
      {state.success && <div className="w-full"><FormMessage state={{ success: state.success }} /></div>}
    </Card>
  );
}
