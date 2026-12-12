// Mail settings. This is the only file (besides src/lib/supabase/env.ts) that reads process.env.
export type MailEnv = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  appUrl: string;
};

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Reads the SMTP settings from .env.local. Returns null when they are not filled in,
 * so creating a user still works and the admin is told that no email was sent.
 */
export function mailEnv(): MailEnv | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM, APP_URL } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  const port = Number(SMTP_PORT ?? 465);
  return {
    host: SMTP_HOST,
    port,
    secure: SMTP_SECURE ? SMTP_SECURE === "true" : port === 465,
    user: SMTP_USER,
    pass: SMTP_PASS,
    from: MAIL_FROM || `Builder–Vendor <${SMTP_USER}>`,
    appUrl: (APP_URL || "http://localhost:3000").replace(/\/+$/, ""),
  };
}
