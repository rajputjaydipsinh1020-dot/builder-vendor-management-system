// The password rule for admin-created accounts and the change-password page.
// The database checks the same rule again (is_strong_password in upgrade-002.sql).

export const PASSWORD_RULES = [
  { id: "length", label: "8 to 15 characters", test: (p: string) => p.length >= 8 && p.length <= 15 },
  { id: "upper", label: "One capital letter (A-Z)", test: (p: string) => /[A-Z]/.test(p) },
  { id: "lower", label: "One small letter (a-z)", test: (p: string) => /[a-z]/.test(p) },
  { id: "digit", label: "One number (0-9)", test: (p: string) => /[0-9]/.test(p) },
  { id: "special", label: "One special character (! @ # $ …)", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const;

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Returns the first broken rule as a sentence, or null when the password is strong.
 */
export function validateStrongPassword(password: string): string | null {
  const broken = PASSWORD_RULES.find((rule) => !rule.test(password));
  return broken ? `Password needs: ${broken.label.toLowerCase()}.` : null;
}

const SETS = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789", "!@#$%&*?"];

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description A random 12-character password that meets every rule (one from each character set,
 * the rest from all of them), shuffled. Uses the browser's / Node's secure random numbers.
 */
export function generatePassword(): string {
  const pick = (chars: string) => chars[crypto.getRandomValues(new Uint32Array(1))[0] % chars.length];
  const all = SETS.join("");
  const chars = [...SETS.map(pick), ...Array.from({ length: 8 }, () => pick(all))];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
