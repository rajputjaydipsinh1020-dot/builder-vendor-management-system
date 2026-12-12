// PATCH /api/admin/roles/:id (edit name, status, matrix) and DELETE /api/admin/roles/:id.
import { revalidatePath } from "next/cache";
import { permissionsInput } from "@/lib/admin-input";
import { validateRole } from "@/lib/admin-validation";
import { ApiError, authorize, dbError, readBody, route, text } from "@/lib/api-server";
import { isUuid } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Edits a role and replaces its permissions (the dashboard type cannot change after creation).
 */
export const PATCH = route(async (request, { params }: Context) => {
  await authorize("admin", { module: "Roles", right: "update" });
  const { id } = await params;
  if (!isUuid(id)) throw new ApiError(404, "Role not found.");
  const body = await readBody(request);
  const input = { name: text(body.name), kind: "", status: text(body.status), permissions: permissionsInput(body.permissions) };
  const invalid = validateRole(input, false);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const current = await supabase.from("roles").select("kind").eq("id", id).maybeSingle();
  if (current.error) throw dbError(current.error);
  if (!current.data) throw new ApiError(404, "Role not found.");
  const { error } = await supabase.rpc("admin_save_role", {
    p_id: id, p_name: input.name, p_kind: current.data.kind, p_status: input.status, p_permissions: input.permissions,
  });
  if (error) throw dbError(error);
  revalidatePath("/admin", "layout");
  return { success: "Role saved." };
});

export const DELETE = route(async (_request, { params }: Context) => {
  await authorize("admin", { module: "Roles", right: "delete" });
  const { id } = await params;
  if (!isUuid(id)) throw new ApiError(404, "Role not found.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_role", { p_id: id });
  if (error) throw dbError(error);
  revalidatePath("/admin", "layout");
  return { success: "Role deleted." };
});
