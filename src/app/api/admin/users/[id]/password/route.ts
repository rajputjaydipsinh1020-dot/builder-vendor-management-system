// POST /api/admin/users/:id/password : the super admin sets a new temporary password for a user.
import { userInput } from "@/lib/admin-input";
import { ApiError, authorize, dbError, readBody, route } from "@/lib/api-server";
import { mailEnv } from "@/lib/mail/env";
import { sendMail } from "@/lib/mail/send";
import { welcomeEmail } from "@/lib/mail/templates/welcome";
import { validateStrongPassword } from "@/lib/password-rules";
import { isUuid } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Resets the password through admin_set_password() (the user must change it at the next
 * login) and emails it. Name and email for the message come from admin_list_users().
 */
export const POST = route(async (request, { params }: Context) => {
  await authorize("admin", { module: "Users", right: "update" });
  const { id } = await params;
  if (!isUuid(id)) throw new ApiError(404, "User not found.");
  const { password } = userInput(await readBody(request));
  const invalid = validateStrongPassword(password);
  if (invalid) throw new ApiError(400, invalid);

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_password", { p_user_id: id, p_password: password });
  if (error) throw dbError(error);

  const users = await supabase.rpc("admin_list_users");
  const user = ((users.data ?? []) as { id: string; email: string; full_name: string }[]).find((u) => u.id === id);
  if (!user) return { success: "Password reset. The user must change it at the next login." };
  const mail = welcomeEmail({
    kind: "reset", name: user.full_name, email: user.email, password,
    loginUrl: `${mailEnv()?.appUrl ?? request.nextUrl.origin}/login`, year: new Date().getFullYear(),
  });
  const sent = await sendMail({ to: user.email, ...mail });
  return sent.sent
    ? { success: "Password reset and emailed. The user must change it at the next login." }
    : { success: "Password reset.", warning: "The email could not be sent. Share the password yourself." };
});
