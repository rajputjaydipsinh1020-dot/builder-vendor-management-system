// Reads a House ID (such as HSE-3FA9C21B) from typed text or a scanned QR code.

const CODE = /^HSE-[0-9A-F]{8}$/i;

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Returns the upper-case House ID, or null. Accepts the bare ID, or (when host is given)
 * this app's own link https://<host>/vendor/find?code=<ID> that the house QR codes contain.
 * Links to any other site are refused.
 */
export function parseHouseCode(text: string, host?: string): string | null {
  const value = text.trim();
  if (CODE.test(value)) return value.toUpperCase();
  if (!host || !URL.canParse(value)) return null;

  const url = new URL(value);
  if (url.host !== host || url.pathname !== "/vendor/find") return null;
  const code = url.searchParams.get("code")?.trim() ?? "";
  return CODE.test(code) ? code.toUpperCase() : null;
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description The link printed in a house QR code: opens "Find a house" with the ID filled in, so a normal phone camera works too.
 */
export const houseQrLink = (origin: string, houseCode: string) =>
  `${origin}/vendor/find?code=${encodeURIComponent(houseCode)}`;
