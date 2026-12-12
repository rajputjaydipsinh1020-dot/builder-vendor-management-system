// POST /api/auth/login
import { ApiError, readBody, route, text } from "@/lib/api-server";
import { safeNextPath } from "@/lib/redirect";
import { createClient } from "@/lib/supabase/server";
import { validateEmail } from "@/lib/validation";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Logs in with email + password, then sends the user to the safe ?next= page or "/".
 */
export const POST = route(async (request) => {
  const body = await readBody(request);
  const email = text(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const invalid = validateEmail(email) ?? (password ? null : "Enter your password.");
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    throw new ApiError(401, error.code === "email_not_confirmed"
      ? "Please confirm your email first. Check your inbox."
      : "Wrong email or password.");
  }
  // "/" forwards to the right dashboard; next is only ever a path on this site.
  return { redirect: safeNextPath(text(body.next)) };
});
