// POST /api/admin/users : the super admin creates a user, then the welcome email is sent.
import { revalidatePath } from "next/cache";
import { userInput } from "@/lib/admin-input";
import { validateUser } from "@/lib/admin-validation";
import { ApiError, authorize, dbError, readBody, route } from "@/lib/api-server";
import { mailEnv } from "@/lib/mail/env";
import { sendMail } from "@/lib/mail/send";
import { welcomeEmail } from "@/lib/mail/templates/welcome";
import { createClient } from "@/lib/supabase/server";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Creates the account through admin_create_user() (no secret key), then emails the login
 * details. A mail failure does not undo the account: the admin is told to share the password.
 */
export const POST = route(async (request) => {
  await authorize("admin", { module: "Users", right: "create" });
  const input = userInput(await readBody(request));
  const invalid = validateUser(input, true);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_create_user", {
    p_email: input.email, p_password: input.password, p_full_name: input.fullName,
    p_company_name: input.companyName, p_role_id: input.roleId, p_status: input.status,
    p_avatar_path: input.avatarPath || null,
  });
  if (error) throw dbError(error);
  revalidatePath("/admin", "layout");

  const mail = welcomeEmail({
    kind: "welcome", name: input.fullName, email: input.email, password: input.password,
    loginUrl: `${mailEnv()?.appUrl ?? request.nextUrl.origin}/login`, year: new Date().getFullYear(),
  });
  const sent = await sendMail({ to: input.email, ...mail });
  return sent.sent
    ? { success: "User created. A welcome email with the login details was sent." }
    : { success: "User created.", warning: "The email could not be sent. Check the SMTP settings in .env.local and share the password yourself." };
});
