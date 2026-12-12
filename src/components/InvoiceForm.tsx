"use client";
import { LoaderCircle, Plus, Send, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createInvoice } from "@/lib/api-client";
import { formatMoney, grandTotalPaise, lineTotalPaise } from "@/lib/money";
import type { PaymentStatus } from "@/lib/types";
import { validateInvoice, type ItemInput } from "@/lib/validation";
import { SectionCard } from "./common";
import { ConfirmDialog } from "./ConfirmDialog";
import { FormMessage } from "./FormMessage";
import { InvoicePaymentSection, PAYMENT_LABELS } from "./InvoicePaymentSection";

type Row = ItemInput & { key: number };
const emptyRow = (key: number): Row => ({ key, productName: "", quantity: "", unitPrice: "" });

function ItemRow({ row, index, canRemove, onChange, onRemove }: {
  row: Row;
  index: number;
  canRemove: boolean;
  onChange: (field: keyof ItemInput, value: string) => void;
  onRemove: () => void;
}) {
  const id = `item-${row.key}`;
  return (
    <div className="grid grid-cols-2 gap-3 p-4 @xl:grid-cols-[2fr_1fr_1fr_1fr_auto] @xl:items-end">
      <div className="col-span-2 grid gap-2 @xl:col-span-1">
        <Label htmlFor={`${id}-name`}><span className="font-mono text-xs text-muted-foreground">#{index + 1}</span>Product name</Label>
        <Input id={`${id}-name`} required maxLength={120} value={row.productName} onChange={(e) => onChange("productName", e.target.value)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-qty`}>Quantity</Label>
        <Input id={`${id}-qty`} className="font-mono tabular-nums" type="number" inputMode="decimal" min="0.01" step="0.01" required value={row.quantity} onChange={(e) => onChange("quantity", e.target.value)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-price`}>Unit price</Label>
        <Input id={`${id}-price`} className="font-mono tabular-nums" type="number" inputMode="decimal" min="0.01" step="0.01" required value={row.unitPrice} onChange={(e) => onChange("unitPrice", e.target.value)} />
      </div>
      <div className="grid gap-2">
        <span className="text-sm font-medium">Total price</span>
        <output className="flex h-10 items-center font-mono font-semibold tabular-nums">{formatMoney(lineTotalPaise(row.quantity, row.unitPrice) / 100)}</output>
      </div>
      <Button type="button" variant="ghost" className="text-danger-ink hover:bg-danger-soft hover:text-danger-ink" disabled={!canRemove} aria-label={`Remove product ${index + 1}`} onClick={onRemove}>
        <Trash2 aria-hidden /><span className="@xl:sr-only">Remove</span>
      </Button>
    </div>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Vendor's invoice form (inside a FormDrawer): product rows with live totals, payment status,
 * and a summary the vendor confirms before the invoice is sent to the builder (REQ-APPR-02).
 * Rows lay out by the drawer's width (container queries), not the window's.
 */
export function InvoiceForm({ houseCode, houseName }: { houseCode: string; houseName: string }) {
  const [rows, setRows] = useState<Row[]>([emptyRow(0)]);
  const [nextKey, setNextKey] = useState(1);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("unpaid");
  const [amountPaid, setAmountPaid] = useState("");
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  // Totals are not stored in state: they are recalculated on every render.
  const total = grandTotalPaise(rows);
  const paid = paymentStatus === "paid" ? total : paymentStatus === "unpaid" ? 0 : Math.round(Number(amountPaid || 0) * 100);
  const input = { houseCode, paymentStatus, amountPaid, items: rows.map(({ key: _key, ...item }) => item) };

  function updateRow(key: number, field: keyof ItemInput, value: string) {
    setRows(rows.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  }

  function addRow() {
    setRows([...rows, emptyRow(nextKey)]);
    setNextKey(nextKey + 1);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const invalid = validateInvoice(input);
    setError(invalid ?? undefined);
    if (!invalid) setConfirming(true);
  }

  function send() {
    setConfirming(false);
    startTransition(async () => {
      const result = await createInvoice(input); // redirects when it succeeds
      setError(result?.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="@container space-y-5">
      <SectionCard title="Products" aside={<span className="text-sm text-muted-foreground">{rows.length} of 50</span>}>
        <div className="divide-y">
          {rows.map((row, index) => (
            <ItemRow key={row.key} row={row} index={index} canRemove={rows.length > 1}
              onChange={(field, value) => updateRow(row.key, field, value)}
              onRemove={() => setRows(rows.filter((r) => r.key !== row.key))} />
          ))}
        </div>
        <div className="border-t p-4 sm:px-5">
          <Button type="button" variant="outline" disabled={rows.length >= 50} onClick={addRow}><Plus aria-hidden />Add product</Button>
        </div>
      </SectionCard>

      <InvoicePaymentSection paymentStatus={paymentStatus} setPaymentStatus={setPaymentStatus}
        amountPaid={amountPaid} setAmountPaid={setAmountPaid} total={total} paid={paid} />

      <div className="sticky -bottom-5 -mx-5 space-y-3 border-t bg-background/95 px-5 py-4 backdrop-blur-sm">
        <FormMessage state={{ error }} />
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden /> : <Send aria-hidden />}
          {pending ? "Submitting…" : `Submit invoice · ${formatMoney(total / 100)}`}
        </Button>
      </div>

      <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="Submit this invoice?"
        description={`It goes to the builder of ${houseName} (${houseCode}) for approval. You cannot edit it afterwards.`}
        confirmLabel="Submit invoice" onConfirm={send}>
        <dl className="space-y-1 rounded-lg bg-muted p-3 text-sm">
          <div className="flex justify-between"><dt>Products</dt><dd>{rows.length}</dd></div>
          <div className="flex justify-between font-semibold"><dt>Grand total</dt><dd className="font-mono tabular-nums">{formatMoney(total / 100)}</dd></div>
          <div className="flex justify-between"><dt>Payment</dt><dd>{PAYMENT_LABELS[paymentStatus]} · paid {formatMoney(paid / 100)}</dd></div>
          <div className="flex justify-between"><dt>Outstanding</dt><dd className="font-mono tabular-nums">{formatMoney(Math.max(total - paid, 0) / 100)}</dd></div>
        </dl>
      </ConfirmDialog>
    </form>
  );
}
