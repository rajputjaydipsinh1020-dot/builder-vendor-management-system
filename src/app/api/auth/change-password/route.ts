// POST /api/auth/change-password : the logged-in user sets a new password (forced after the first login).
import { ApiError, readBody, route } from "@/lib/api-server";
import { validateNewPassword } from "@/lib/admin-validation";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Checks the strong-password rule, changes the password in Supabase Auth and clears the
 * "must change password" flag. Open to any logged-in user, because it is the page they are sent to.
 */
export const POST = route(async (request) => {
  const profile = await getProfile();
  if (!profile) throw new ApiError(401, "Please log in again.");
  const body = await readBody(request);
  const password = typeof body.password === "string" ? body.password : "";
  const confirm = typeof body.confirm === "string" ? body.confirm : "";
  const invalid = validateNewPassword(password, confirm);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    throw new ApiError(400, error.code === "same_password"
      ? "Choose a password different from your current one."
      : "Could not change the password. Please try again.");
  }
  const cleared = await supabase.rpc("clear_must_change_password");
  if (cleared.error) throw new ApiError(500, "Password changed, but please log in again.");
  return { redirect: "/" };
});
