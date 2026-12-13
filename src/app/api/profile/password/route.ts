// POST /api/profile/password : the logged-in user changes their own password from My profile.
import { ApiError, authorizeUser, readBody, route } from "@/lib/api-server";
import { validateNewPassword } from "@/lib/admin-validation";
import { createClient } from "@/lib/supabase/server";

const str = (value: unknown) => (typeof value === "string" ? value : "");

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Checks the current password (by logging in with it again), then the 8–15 strong rule and
 * the confirmation, then saves the new password in Supabase Auth.
 */
export const POST = route(async (request) => {
  await authorizeUser();
  const body = await readBody(request);
  const current = str(body.currentPassword);
  const password = str(body.password);
  if (!current) throw new ApiError(400, "Enter your current password.");
  const invalid = validateNewPassword(password, str(body.confirm));
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : "";
  const check = await supabase.auth.signInWithPassword({ email, password: current });
  if (check.error) throw new ApiError(400, "Your current password is not correct.");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    throw new ApiError(400, error.code === "same_password"
      ? "Choose a password different from your current one."
      : "Could not change the password. Please try again.");
  }
  return { success: "Password changed." };
});
