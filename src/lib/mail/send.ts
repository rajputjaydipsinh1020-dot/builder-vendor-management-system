// Sends one e-mail over SMTP. Import it from route handlers only (it needs the SMTP password).
import nodemailer from "nodemailer";
import { mailEnv } from "./env";
import { LOGO_PNG_BASE64 } from "./logo";

export type MailResult = { sent: true } | { sent: false; reason: "not-configured" | "failed" };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Sends an HTML + plain-text email with the site logo attached inline (cid:logo).
 * Never throws: a mail problem must not undo the action that caused it. Only the error code is logged.
 */
export async function sendMail(message: { to: string; subject: string; html: string; text: string }): Promise<MailResult> {
  const env = mailEnv();
  if (!env) return { sent: false, reason: "not-configured" };
  try {
    const transport = nodemailer.createTransport({
      host: env.host,
      port: env.port,
      secure: env.secure,
      auth: { user: env.user, pass: env.pass },
    });
    await transport.sendMail({
      from: env.from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
      attachments: [{ filename: "logo.png", content: LOGO_PNG_BASE64, encoding: "base64", cid: "logo", contentType: "image/png" }],
    });
    return { sent: true };
  } catch (error) {
    const code = (error as { code?: string }).code;
    console.error("sendMail failed", { code });
    return { sent: false, reason: "failed" };
  }
}
