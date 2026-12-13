// Turns a database error into a message a person can understand.
export function friendlyError(error: { code?: string; message: string }): string {
  // P0001 = a message we wrote ourselves with "raise exception" in schema.sql
  if (error.code === "P0001") return error.message;
  if (error.code === "23503") {
    return "This house already has invoices, so it cannot be deleted.";
  }
  // 42501 = no permission: our own "Unauthorized: ..." text from upgrade-003.sql, or a Row Level Security refusal.
  if (error.code === "42501") return error.message.startsWith("Unauthorized:") ? error.message : "Unauthorized: you are not allowed to do that.";
  if (error.code === "23505") return "That name already exists. Choose another.";
  if (error.code === "23514") return "One of the values is not allowed. Check the form.";
  console.error(error); // full details stay in the server log
  return "Something went wrong. Please try again.";
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Turns a Supabase Auth sign-up error into a clear message (TC-AUTH-003);
 * unknown errors are logged on the server and shown as a generic message.
 */
export function friendlySignUpError(error: { code?: string; message: string }): string {
  if (error.code === "user_already_exists" || error.code === "email_exists") {
    return "An account with this email already exists. Log in instead.";
  }
  if (error.code === "weak_password") return "Choose a stronger password (at least 8 characters, a letter and a number).";
  if (error.code?.startsWith("over_")) return "Too many attempts. Wait a minute and try again.";
  console.error(error); // full details stay in the server log
  return "Could not create the account. Please try again.";
}
