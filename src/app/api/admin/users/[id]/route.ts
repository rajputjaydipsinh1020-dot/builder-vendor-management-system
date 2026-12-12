// PATCH /api/admin/users/:id : the super admin edits a user's name, role, status or image.
import { revalidatePath } from "next/cache";
import { userInput } from "@/lib/admin-input";
import { validateUser } from "@/lib/admin-validation";
import { ApiError, authorize, dbError, readBody, route } from "@/lib/api-server";
import { isUuid } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Updates a profile through admin_update_user(); the database refuses self-lockout and
 * a role change under a user's existing houses or invoices.
 */
export const PATCH = route(async (request, { params }: Context) => {
  await authorize("admin", { module: "Users", right: "update" });
  const { id } = await params;
  if (!isUuid(id)) throw new ApiError(404, "User not found.");
  const input = userInput(await readBody(request));
  const invalid = validateUser(input, false);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_user", {
    p_user_id: id, p_full_name: input.fullName, p_company_name: input.companyName,
    p_role_id: input.roleId, p_status: input.status, p_avatar_path: input.avatarPath || null,
  });
  if (error) throw dbError(error);
  revalidatePath("/admin", "layout");
  return { success: "User saved." };
});
