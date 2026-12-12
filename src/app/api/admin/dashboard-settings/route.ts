// POST /api/admin/dashboard-settings : the super admin chooses which dashboard parts a role sees.
import { revalidatePath } from "next/cache";
import { widgetsInput } from "@/lib/admin-input";
import { validateWidgets } from "@/lib/admin-validation";
import { ApiError, authorize, dbError, readBody, route, text } from "@/lib/api-server";
import { isUuid } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Saves the widget switches of one role through admin_save_dashboard().
 */
export const POST = route(async (request) => {
  await authorize("admin", { module: "Settings", right: "update" });
  const body = await readBody(request);
  const roleId = text(body.roleId);
  const widgets = widgetsInput(body.widgets);
  if (!isUuid(roleId)) throw new ApiError(400, "Choose a role.");
  const invalid = validateWidgets(widgets);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_save_dashboard", { p_role_id: roleId, p_widgets: widgets });
  if (error) throw dbError(error);
  revalidatePath("/", "layout");
  return { success: "Dashboard settings saved." };
});
