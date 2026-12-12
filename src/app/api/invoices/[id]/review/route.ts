// POST /api/invoices/:id/review : the builder approves or rejects.
// The database function checks ownership and that the invoice is still pending.
import { revalidatePath } from "next/cache";
import { ApiError, authorize, dbError, readBody, route, text } from "@/lib/api-server";
import { createClient } from "@/lib/supabase/server";
import { validateReview } from "@/lib/validation";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Approves or rejects a pending invoice; a rejection needs a 5-500 character reason.
 */
export const POST = route(async (request, { params }: { params: Promise<{ id: string }> }) => {
  await authorize("builder", { module: "Invoices", right: "approve" });
  const { id } = await params;
  const body = await readBody(request);
  const decision = text(body.decision);
  const remarks = text(body.remarks);
  const invalid = validateReview(decision, remarks);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { error } = await supabase.rpc("review_invoice", { p_invoice_id: id, p_decision: decision, p_remarks: remarks });
  if (error) throw dbError(error);
  revalidatePath("/builder", "layout");
  revalidatePath("/vendor", "layout");
  return { success: `Invoice ${decision}.` };
});
