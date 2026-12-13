// Input checks for the super admin screens. Same idea as validation.ts: every function returns
// an error message, or null when the input is fine. The database checks everything again.
import { validateStrongPassword } from "./password-rules";
import { RIGHT_NAMES } from "./rbac";
import { isUuid } from "./search";
import { validateEmail } from "./validation";

const STATUSES = ["active", "inactive"];
const KINDS = ["admin", "builder", "vendor"];

export const isStatus = (value: string) => STATUSES.includes(value);

export function validateName(name: string, label: string): string | null {
  return name.length >= 2 && name.length <= 50 ? null : `${label} must be 2 to 50 characters.`;
}

export type PermissionInput = { module_id: string; right_id: string };

export function validateRole(input: { name: string; kind: string; status: string; permissions: PermissionInput[] }, creating: boolean): string | null {
  const nameError = validateName(input.name, "Role name");
  if (nameError) return nameError;
  if (!isStatus(input.status)) return "Choose Active or Inactive.";
  if (creating && !KINDS.includes(input.kind)) return "Choose the dashboard type.";
  const bad = input.permissions.some((p) => !isUuid(p.module_id) || !isUuid(p.right_id));
  return bad ? "A permission is not valid." : null;
}

export function validateModule(input: { name: string; status: string }): string | null {
  return validateName(input.name, "Module name") ?? (isStatus(input.status) ? null : "Choose Active or Inactive.");
}

export function validateRight(input: { name: string; url: string; status: string }): string | null {
  if (!(RIGHT_NAMES as readonly string[]).includes(input.name)) return "Choose a right from the list.";
  if (!/^\/[A-Za-z0-9/_\-[\].]*$/.test(input.url) || input.url.length > 120) return "The URL must start with / (for example /houses/new).";
  return isStatus(input.status) ? null : "Choose Active or Inactive.";
}

export type UserInput = {
  email: string;
  password: string;
  fullName: string;
  companyName: string;
  roleId: string;
  status: string;
  avatarPath: string;
};

/** "<uuid>.<ext>" (uploaded by the admin) or "<user id>/<uuid>.<ext>" (uploaded by the user on My profile). */
export const AVATAR_PATH = /^([0-9a-f-]{36}\/)?[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$/;

/** creating: email and password are required; editing: only the profile fields are checked. */
export function validateUser(input: UserInput, creating: boolean): string | null {
  if (input.fullName.length < 2 || input.fullName.length > 100) return "Full name must be 2 to 100 characters.";
  if (input.companyName.length > 120) return "Company name must be at most 120 characters.";
  if (!isUuid(input.roleId)) return "Choose a role.";
  if (!isStatus(input.status)) return "Choose Active or Inactive.";
  if (input.avatarPath && !AVATAR_PATH.test(input.avatarPath)) return "The image is not valid. Upload it again.";
  if (!creating) return null;
  return validateEmail(input.email) ?? validateStrongPassword(input.password);
}

/** The change-password page: new password + confirm. */
export function validateNewPassword(password: string, confirm: string): string | null {
  if (password !== confirm) return "The two passwords do not match.";
  return validateStrongPassword(password);
}

export function validateWidgets(widgets: { key: string; enabled: boolean }[]): string | null {
  return widgets.every((w) => /^[a-z_]{2,40}$/.test(w.key) && typeof w.enabled === "boolean") ? null : "A dashboard item is not valid.";
}
