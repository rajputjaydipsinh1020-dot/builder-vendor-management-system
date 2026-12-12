// PATCH /api/admin/modules/:id (edit) and DELETE /api/admin/modules/:id.
import { revalidatePath } from "next/cache";
import { validateModule } from "@/lib/admin-validation";
import { ApiError, authorize, dbError, readBody, route, text } from "@/lib/api-server";
import { isUuid } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Edits or deletes a module. A system module cannot be deleted (RLS); deleting removes its role permissions.
 */
export const PATCH = route(async (request, { params }: Context) => {
  await authorize("admin", { module: "Modules", right: "update" });
  const { id } = await params;
  if (!isUuid(id)) throw new ApiError(404, "Module not found.");
  const body = await readBody(request);
  const input = { name: text(body.name), status: text(body.status) };
  const invalid = validateModule(input);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { data, error } = await supabase.from("modules").update({ name: input.name, status: input.status }).eq("id", id).select("id").maybeSingle();
  if (error) throw dbError(error);
  if (!data) throw new ApiError(404, "Module not found.");
  revalidatePath("/admin", "layout");
  return { success: "Module saved." };
});

export const DELETE = route(async (_request, { params }: Context) => {
  await authorize("admin", { module: "Modules", right: "delete" });
  const { id } = await params;
  if (!isUuid(id)) throw new ApiError(404, "Module not found.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("modules").delete().eq("id", id).select("id").maybeSingle();
  if (error) throw dbError(error);
  if (!data) throw new ApiError(404, "Module not found, or it is a system module that cannot be deleted.");
  revalidatePath("/admin", "layout");
  return { success: "Module deleted." };
});
