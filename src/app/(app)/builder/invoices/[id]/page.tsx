import { InvoiceDetail } from "@/components/InvoiceDetail";
import { ReviewForm } from "@/components/ReviewForm";
import { PageHeader } from "@/components/common";
import { can, requireAccess } from "@/lib/permissions";
import { formatInvoiceNumber } from "@/lib/money";
import { getInvoice } from "@/lib/queries";

export default async function BuilderInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAccess("builder", "Invoices");
  const { id } = await params;
  const [canApprove, showPayments] = await Promise.all([can("Invoices", "approve"), can("Payments", "read")]);
  const { invoice, items, payments } = await getInvoice(id);

  return (
    <>
      <PageHeader title={formatInvoiceNumber(invoice.invoice_number)} />
      <div className="space-y-6">
        <ReviewForm invoiceId={invoice.id} pendingReview={canApprove && invoice.status === "pending"} />
        <InvoiceDetail invoice={invoice} items={items} payments={payments} showPayments={showPayments} />
      </div>
    </>
  );
}
