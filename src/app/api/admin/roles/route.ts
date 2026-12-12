// POST /api/admin/roles : the super admin creates a role with its module / right matrix.
import { revalidatePath } from "next/cache";
import { permissionsInput } from "@/lib/admin-input";
import { validateRole } from "@/lib/admin-validation";
import { ApiError, authorize, dbError, readBody, route, text } from "@/lib/api-server";
import { createClient } from "@/lib/supabase/server";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Creates a role (name, dashboard type, status) and saves its permissions in one
 * transaction through admin_save_role().
 */
export const POST = route(async (request) => {
  await authorize("admin", { module: "Roles", right: "create" });
  const body = await readBody(request);
  const input = { name: text(body.name), kind: text(body.kind), status: text(body.status), permissions: permissionsInput(body.permissions) };
  const invalid = validateRole(input, true);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_save_role", {
    p_id: null, p_name: input.name, p_kind: input.kind, p_status: input.status, p_permissions: input.permissions,
  });
  if (error) throw dbError(error);
  revalidatePath("/admin", "layout");
  return { success: "Role created." };
});
