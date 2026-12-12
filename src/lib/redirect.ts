// Where to send a user after login. Only paths on this site are allowed (no open redirects).

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Returns value when it is a same-site path such as /vendor/find?code=HSE-1A2B3C4D,
 * otherwise "/" (which forwards to the user's dashboard). Blocks //evil.com, /\evil.com and full URLs.
 */
export function safeNextPath(value: string): string {
  const ok = value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") && !value.includes("://") && value.length <= 300;
  return ok ? value : "/";
}
