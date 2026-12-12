// POST /api/auth/register
import { ApiError, readBody, route, text } from "@/lib/api-server";
import { friendlySignUpError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { validateRegistration } from "@/lib/validation";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Creates a builder or vendor account; Supabase errors become clear messages.
 */
export const POST = route(async (request) => {
  const body = await readBody(request);
  const input = {
    fullName: text(body.fullName),
    companyName: text(body.companyName),
    email: text(body.email),
    password: typeof body.password === "string" ? body.password : "",
    role: text(body.role),
  };
  const invalid = validateRegistration(input);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  // Supabase Auth hashes the password. We never store it ourselves.
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { role: input.role, full_name: input.fullName, company_name: input.companyName },
      emailRedirectTo: `${request.nextUrl.origin}/auth/callback`,
    },
  });
  if (error) throw new ApiError(400, friendlySignUpError(error));

  // No session means "Confirm email" is switched on in Supabase.
  if (!data.session) return { success: "Check your email and click the confirmation link, then log in." };
  return { redirect: "/" };
});
