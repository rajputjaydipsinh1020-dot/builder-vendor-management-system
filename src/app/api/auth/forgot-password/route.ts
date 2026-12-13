// POST /api/auth/forgot-password : sends a password reset link (Supabase Auth e-mail).
import { ApiError, readBody, route, text } from "@/lib/api-server";
import { createClient } from "@/lib/supabase/server";
import { validateEmail } from "@/lib/validation";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Asks Supabase to e-mail a one-time reset link that opens /auth/callback and then
 * /change-password. Always gives the same answer, so nobody can find out which e-mails have an account.
 * The link's site must be listed in Supabase → Authentication → URL Configuration → Redirect URLs.
 */
export const POST = route(async (request) => {
  const body = await readBody(request);
  const email = text(body.email).toLowerCase();
  const invalid = validateEmail(email);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const redirectTo = `${request.nextUrl.origin}/auth/callback?next=/change-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error?.code?.startsWith("over_")) throw new ApiError(429, "Too many attempts. Wait a minute and try again.");
  if (error) console.error("password reset e-mail failed:", error.code); // never the address
  return { success: "If an account exists for this email, a reset link is on its way. Check your inbox." };
});
