// PATCH /api/admin/rights/:id (edit) and DELETE /api/admin/rights/:id.
import { revalidatePath } from "next/cache";
import { validateRight } from "@/lib/admin-validation";
import { ApiError, authorize, dbError, readBody, route, text } from "@/lib/api-server";
import { isUuid } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Edits or deletes a right. A system module cannot be deleted (RLS); deleting removes its role permissions.
 */
export const PATCH = route(async (request, { params }: Context) => {
  await authorize("admin", { module: "Rights", right: "update" });
  const { id } = await params;
  if (!isUuid(id)) throw new ApiError(404, "Right not found.");
  const body = await readBody(request);
  const input = { name: text(body.name), url: text(body.url), status: text(body.status) };
  const invalid = validateRight(input);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { data, error } = await supabase.from("rights").update({ name: input.name, url: input.url, status: input.status }).eq("id", id).select("id").maybeSingle();
  if (error) throw dbError(error);
  if (!data) throw new ApiError(404, "Right not found.");
  revalidatePath("/admin", "layout");
  return { success: "Right saved." };
});

export const DELETE = route(async (_request, { params }: Context) => {
  await authorize("admin", { module: "Rights", right: "delete" });
  const { id } = await params;
  if (!isUuid(id)) throw new ApiError(404, "Right not found.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("rights").delete().eq("id", id).select("id").maybeSingle();
  if (error) throw dbError(error);
  if (!data) throw new ApiError(404, "Right not found, or it is a system module that cannot be deleted.");
  revalidatePath("/admin", "layout");
  return { success: "Right deleted." };
});
