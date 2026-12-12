// POST /api/invoices : a vendor submits an invoice.
// Only quantity and price are sent. The database calculates the totals.
import { revalidatePath } from "next/cache";
import { ApiError, authorize, dbError, readBody, route, text } from "@/lib/api-server";
import { createClient } from "@/lib/supabase/server";
import type { PaymentStatus } from "@/lib/types";
import { validateInvoice, type InvoiceInput } from "@/lib/validation";

export const POST = route(async (request) => {
  await authorize("vendor", { module: "Invoices", right: "create" });
  const body = await readBody(request);
  const rawItems = Array.isArray(body.items) ? (body.items as Record<string, unknown>[]) : [];
  const input: InvoiceInput = {
    houseCode: text(body.houseCode),
    paymentStatus: text(body.paymentStatus) as PaymentStatus,
    amountPaid: text(body.amountPaid),
    items: rawItems.map((item) => ({
      productName: text(item?.productName),
      quantity: text(item?.quantity),
      unitPrice: text(item?.unitPrice),
    })),
  };
  const invalid = validateInvoice(input);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_invoice", {
    p_house_code: input.houseCode,
    p_items: input.items.map((item) => ({
      product_name: item.productName,
      quantity: Number(item.quantity),
      unit_price: Number(item.unitPrice),
    })),
    p_payment_status: input.paymentStatus,
    p_amount_paid: input.paymentStatus === "partially_paid" ? Number(input.amountPaid) : 0,
  });
  if (error) throw dbError(error);
  revalidatePath("/vendor", "layout");
  return { redirect: `/vendor/invoices/${data}` };
});
