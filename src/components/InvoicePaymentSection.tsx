"use client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatMoney } from "@/lib/money";
import type { PaymentStatus } from "@/lib/types";

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  partially_paid: "Partially paid",
  paid: "Fully paid",
};

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Payment status picker (full / partial / unpaid) plus live grand total, amount paid and outstanding (all in paise).
 */
export function InvoicePaymentSection({ paymentStatus, setPaymentStatus, amountPaid, setAmountPaid, total, paid }: {
  paymentStatus: PaymentStatus;
  setPaymentStatus: (value: PaymentStatus) => void;
  amountPaid: string;
  setAmountPaid: (value: string) => void;
  total: number;
  paid: number;
}) {
  return (
    <Card className="grid gap-5 px-4 sm:grid-cols-2 sm:px-5">
      <div className="space-y-4">
        <div className="grid gap-2">
          <Label htmlFor="payment-status">Payment status</Label>
          <Select value={paymentStatus} onValueChange={(value) => setPaymentStatus(value as PaymentStatus)}>
            <SelectTrigger id="payment-status" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(PAYMENT_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {paymentStatus === "partially_paid" && (
          <div className="grid gap-2">
            <Label htmlFor="amount-paid">Amount paid</Label>
            <Input id="amount-paid" className="font-mono tabular-nums" type="number" inputMode="decimal" min="0.01" step="0.01" required value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
          </div>
        )}
      </div>
      <dl className="space-y-2 rounded-lg bg-muted p-4 font-mono tabular-nums">
        <div className="flex justify-between border-b pb-2 text-lg font-bold"><dt className="font-sans">Grand total</dt><dd>{formatMoney(total / 100)}</dd></div>
        <div className="flex justify-between text-sm"><dt className="font-sans text-muted-foreground">Amount paid</dt><dd>{formatMoney(paid / 100)}</dd></div>
        <div className="flex justify-between text-sm"><dt className="font-sans text-muted-foreground">Outstanding balance</dt><dd>{formatMoney(Math.max(total - paid, 0) / 100)}</dd></div>
      </dl>
    </Card>
  );
}
