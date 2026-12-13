// PATCH /api/profile : the logged-in user edits their own name, company and photo.
import { revalidatePath } from "next/cache";
import { ApiError, authorizeUser, dbError, readBody, route, text } from "@/lib/api-server";
import { AVATAR_PATH } from "@/lib/admin-validation";
import { createClient } from "@/lib/supabase/server";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Validates the fields and saves them through update_my_profile(), which can never change
 * the role, status or the forced password change (and only accepts a photo in the user's own folder).
 */
export const PATCH = route(async (request) => {
  const profile = await authorizeUser();
  const body = await readBody(request);
  const fullName = text(body.fullName);
  const companyName = text(body.companyName);
  const avatarPath = text(body.avatarPath);
  if (fullName.length < 2 || fullName.length > 100) throw new ApiError(400, "Full name must be 2 to 100 characters.");
  if (companyName.length > 120) throw new ApiError(400, "Company name must be at most 120 characters.");
  if (avatarPath && avatarPath !== profile.avatar_path && !(AVATAR_PATH.test(avatarPath) && avatarPath.startsWith(`${profile.id}/`))) {
    throw new ApiError(400, "The image is not valid. Upload it again.");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_my_profile", { p_full_name: fullName, p_company_name: companyName, p_avatar_path: avatarPath });
  if (error) throw dbError(error);
  revalidatePath("/", "layout");
  return { success: "Profile saved." };
});
