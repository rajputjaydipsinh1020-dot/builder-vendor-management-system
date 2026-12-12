// POST /api/invoices/:id/payments : the vendor records money received.
// The database compares the amount with the real outstanding balance.
import { revalidatePath } from "next/cache";
import { ApiError, authorize, dbError, readBody, route, text } from "@/lib/api-server";
import { createClient } from "@/lib/supabase/server";
import { validatePayment } from "@/lib/validation";

export const POST = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  await authorize("vendor", { module: "Payments", right: "create" });
  const { id } = await params;
  const body = await readBody(request);
  const amount = text(body.amount);
  const note = text(body.note);
  const invalid = validatePayment(amount, Number.MAX_SAFE_INTEGER); // format check only
  if (invalid) throw new ApiError(400, invalid);
  if (note.length > 200) throw new ApiError(400, "Note must be at most 200 characters.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("record_payment", { p_invoice_id: id, p_amount: Number(amount), p_note: note });
  if (error) throw dbError(error);
  revalidatePath("/vendor", "layout");
  return { success: "Payment recorded." };
});
