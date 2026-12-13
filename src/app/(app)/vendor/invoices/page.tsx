import { InvoiceList } from "@/components/InvoiceList";
import { NewInvoiceDrawer } from "@/components/NewInvoiceDrawer";
import { PageHeader } from "@/components/common";
import { can, requireAccess } from "@/lib/permissions";
import { getInvoices, type InvoiceFilters } from "@/lib/queries";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description The vendor's own invoices with approval status, filtered by ?status= and ?q= (search);
 * "New invoice" opens the house search + invoice form in a drawer.
 */
export default async function VendorInvoices({ searchParams }: { searchParams: Promise<InvoiceFilters> }) {
  await requireAccess("vendor", "Invoices");
  const { status, q } = await searchParams;
  const filters = { status, q };
  const [invoices, canCreate, canPay] = await Promise.all([getInvoices(filters), can("Invoices", "create"), can("Payments", "create")]);
  return (
    <>
      <PageHeader title="My invoices" subtitle="Latest 200 invoices you submitted, with their approval and payment status." />
      <InvoiceList invoices={invoices} role="vendor" filters={filters} canPay={canPay} action={canCreate && <NewInvoiceDrawer />} />
    </>
  );
}
