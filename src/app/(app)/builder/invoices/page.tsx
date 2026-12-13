import { InvoiceList } from "@/components/InvoiceList";
import { PageHeader } from "@/components/common";
import { can, requireAccess } from "@/lib/permissions";
import { getInvoices, type InvoiceFilters } from "@/lib/queries";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description Invoices for the builder's houses, filtered by ?status=, ?house= and ?q= (search).
 */
export default async function BuilderInvoices({ searchParams }: { searchParams: Promise<InvoiceFilters> }) {
  await requireAccess("builder", "Invoices");
  const { status, house, q } = await searchParams;
  const filters = { status, house, q };
  const [invoices, canReview] = await Promise.all([getInvoices(filters), can("Invoices", "approve")]);
  return (
    <>
      <PageHeader title="Invoices" subtitle="Invoices submitted by vendors for your houses (latest 200)." />
      <InvoiceList invoices={invoices} role="builder" filters={filters} canReview={canReview} />
    </>
  );
}
