import { InvoiceDetail } from "@/components/InvoiceDetail";
import { PaymentForm } from "@/components/PaymentForm";
import { PageHeader } from "@/components/common";
import { can, requireAccess } from "@/lib/permissions";
import { formatInvoiceNumber } from "@/lib/money";
import { getInvoice } from "@/lib/queries";

export default async function VendorInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAccess("vendor", "Invoices");
  const { id } = await params;
  const [canRecord, showPayments] = await Promise.all([can("Payments", "create"), can("Payments", "read")]);
  const { invoice, items, payments } = await getInvoice(id);

  return (
    <>
      <PageHeader title={formatInvoiceNumber(invoice.invoice_number)} />
      <div className="space-y-6">
        <InvoiceDetail invoice={invoice} items={items} payments={payments} showPayments={showPayments} />
        <PaymentForm
          invoiceId={invoice.id}
          outstanding={invoice.outstanding_balance}
          canPay={canRecord && invoice.status !== "rejected" && invoice.outstanding_balance > 0}
        />
      </div>
    </>
  );
}
