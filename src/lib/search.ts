// Turns search text from the URL into safe filter values for database queries.

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Keeps only letters (with accents / vowel signs), digits, spaces and hyphens (max 60 characters), so the text can
 * go inside a PostgREST filter without changing its meaning. Returns "" when nothing is left.
 */
export function cleanSearch(text: string): string {
  return text
    .replace(/[^\p{L}\p{M}\p{N} -]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Reads an invoice number typed as "INV-000123", "inv123" or "123". Returns null otherwise.
 */
export function invoiceNumberFrom(text: string): number | null {
  const match = text.trim().match(/^(?:INV-?)?(\d{1,12})$/i);
  const number = match ? Number(match[1]) : 0;
  return number > 0 ? number : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description True for a database id (UUID); used to ignore broken ids in the URL.
 */
export const isUuid = (value: string) => UUID.test(value);
