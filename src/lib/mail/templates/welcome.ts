// The "your account is ready" / "your password was reset" email. Table layout + inline CSS,
// because mail clients ignore most modern CSS. The logo is the inline image cid:logo.

/** Set to false to stop sending the temporary password by email (the admin then tells the user). */
export const INCLUDE_PASSWORD = true;

export type WelcomeInput = {
  kind: "welcome" | "reset";
  name: string;
  email: string;
  password: string;
  loginUrl: string;
  year: number;
};

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function credentialRows(input: WelcomeInput) {
  const row = (label: string, value: string) =>
    `<tr><td style="padding:8px 0;color:#64748b;font-size:13px;width:130px">${label}</td>` +
    `<td style="padding:8px 0;color:#0f172a;font-size:15px;font-weight:bold;font-family:'Courier New',monospace">${escapeHtml(value)}</td></tr>`;
  return row("Email", input.email) + (INCLUDE_PASSWORD ? row("Temporary password", input.password) : "");
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Builds the subject, HTML and plain-text body for a new account or a password reset,
 * with the site logo on top and a copyright line at the bottom.
 */
export function welcomeEmail(input: WelcomeInput): { subject: string; html: string; text: string } {
  const isNew = input.kind === "welcome";
  const subject = isNew ? "Your Builder–Vendor account is ready" : "Your Builder–Vendor password was reset";
  const intro = isNew
    ? "An administrator has created an account for you."
    : "An administrator has reset your password.";
  const passwordNote = INCLUDE_PASSWORD
    ? "For your security you will be asked to choose a new password the first time you log in."
    : "Your administrator will give you your temporary password. You will be asked to choose a new one at your first login.";

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;padding:24px 12px"><tr><td align="center">
  <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0">
    <tr><td align="center" style="background:#0f1f4b;padding:28px 24px">
      <img src="cid:logo" width="64" height="64" alt="Builder–Vendor" style="display:block;border:0;border-radius:14px;margin:0 auto 12px">
      <div style="color:#ffffff;font-size:20px;font-weight:bold">Builder–Vendor</div>
      <div style="color:#b6c2e0;font-size:13px;margin-top:4px">Management System</div>
    </td></tr>
    <tr><td style="padding:32px 32px 8px">
      <h1 style="margin:0 0 12px;font-size:22px;color:#0f172a">Hello ${escapeHtml(input.name)},</h1>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155">${intro} Use the details below to log in.</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 16px;margin:0 0 20px">
        <tr><td><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${credentialRows(input)}</table></td></tr>
      </table>
      <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#334155">${passwordNote}</p>
      <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px"><tr><td style="background:#c2410c;border-radius:8px">
        <a href="${escapeHtml(input.loginUrl)}" style="display:inline-block;padding:13px 28px;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none">Log in</a>
      </td></tr></table>
      <p style="margin:0 0 8px;font-size:12px;line-height:1.6;color:#64748b">If the button does not work, copy this link into your browser:<br><a href="${escapeHtml(input.loginUrl)}" style="color:#1d4ed8;word-break:break-all">${escapeHtml(input.loginUrl)}</a></p>
      <p style="margin:16px 0 24px;font-size:12px;line-height:1.6;color:#64748b">If you were not expecting this email, you can ignore it.</p>
    </td></tr>
    <tr><td align="center" style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 24px;font-size:12px;color:#64748b">
      &copy; ${input.year} Builder–Vendor. All rights reserved.
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

  const text = [
    `Hello ${input.name},`,
    "",
    `${intro} Use the details below to log in.`,
    "",
    `Email: ${input.email}`,
    ...(INCLUDE_PASSWORD ? [`Temporary password: ${input.password}`] : []),
    "",
    passwordNote,
    "",
    `Log in: ${input.loginUrl}`,
    "",
    "If you were not expecting this email, you can ignore it.",
    "",
    `© ${input.year} Builder–Vendor. All rights reserved.`,
  ].join("\n");

  return { subject, html, text };
}
