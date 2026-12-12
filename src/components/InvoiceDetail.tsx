import { CircleAlert, IndianRupee, Receipt, Wallet } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatMoney } from "@/lib/money";
import type { Invoice, InvoiceItem, Payment } from "@/lib/types";
import { SectionCard, StatCard, StatusBadge, Td, Th } from "./common";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-1 break-words">{children}</dd>
    </div>
  );
}

function PaymentHistory({ payments }: { payments: Payment[] }) {
  return (
    <SectionCard title="Payment history" icon={Wallet}>
      {payments.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground sm:px-5">No payments recorded.</p>
      ) : (
        <ul className="divide-y">
          {payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm sm:px-5">
              <span>{formatDate(p.paid_at)}{p.note ? <span className="text-muted-foreground"> · {p.note}</span> : ""}</span>
              <strong className="font-mono tabular-nums">{formatMoney(p.amount)}</strong>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

function Products({ items }: { items: InvoiceItem[] }) {
  return (
    <SectionCard title="Products" icon={Receipt}>
      <Table>
        <TableHeader>
          <TableRow><Th>Product</Th><Th className="text-right">Quantity</Th><Th className="text-right">Unit price</Th><Th className="text-right">Total price</Th></TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <Td className="whitespace-normal">{item.product_name}</Td>
              <Td className="num">{item.quantity}</Td>
              <Td className="num">{formatMoney(item.unit_price)}</Td>
              <Td className="num font-semibold">{formatMoney(item.total_price)}</Td>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </SectionCard>
  );
}

/** showPayments: false hides the payment history and paid / outstanding figures (role has no Payments:read). */
export function InvoiceDetail({ invoice, items, payments, showPayments = true }: { invoice: Invoice; items: InvoiceItem[]; payments: Payment[]; showPayments?: boolean }) {
  return (
    <div className="space-y-6">
      <Card className="px-4 sm:px-5">
        <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Fact label="House">{invoice.house_name} <span className="code text-muted-foreground">({invoice.house_code})</span></Fact>
          <Fact label="Builder">{invoice.builder_name}</Fact>
          <Fact label="Vendor">{invoice.vendor_name}</Fact>
          <Fact label="Date">{formatDate(invoice.created_at)}</Fact>
          <Fact label="Approval"><StatusBadge value={invoice.status} /></Fact>
          <Fact label="Payment"><StatusBadge value={invoice.payment_status} /></Fact>
        </dl>
      </Card>

      {invoice.status === "rejected" && (
        <Alert variant="destructive" className="border-destructive/25 bg-danger-soft text-danger-ink">
          <CircleAlert aria-hidden />
          <AlertDescription className="text-danger-ink">
            <span><strong>Rejection reason:</strong> {invoice.rejection_remarks ?? "No reason given."}</span>
          </AlertDescription>
        </Alert>
      )}

      <Products items={items} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Invoice total" value={formatMoney(invoice.total_amount)} icon={Receipt} tone="primary" />
        {showPayments && <StatCard label="Amount paid" value={formatMoney(invoice.amount_paid)} icon={IndianRupee} tone="success" />}
        {showPayments && <StatCard label="Outstanding balance" value={formatMoney(invoice.outstanding_balance)} icon={Wallet} tone="warning" />}
      </div>

      {showPayments && <PaymentHistory payments={payments} />}
    </div>
  );
}
