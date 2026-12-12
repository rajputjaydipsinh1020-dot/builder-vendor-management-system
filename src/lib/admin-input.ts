// Turns the JSON body of an admin request into typed values (before validation).
import { text } from "./api-server";
import type { PermissionInput, UserInput } from "./admin-validation";

export function userInput(body: Record<string, unknown>): UserInput {
  return {
    email: text(body.email).toLowerCase(),
    password: typeof body.password === "string" ? body.password : "",
    fullName: text(body.fullName),
    companyName: text(body.companyName),
    roleId: text(body.roleId),
    status: text(body.status),
    avatarPath: text(body.avatarPath),
  };
}

export function permissionsInput(value: unknown): PermissionInput[] {
  if (!Array.isArray(value)) return [];
  return value.map((p) => ({ module_id: text(p?.module_id), right_id: text(p?.right_id) }));
}

export function widgetsInput(value: unknown): { key: string; enabled: boolean }[] {
  if (!Array.isArray(value)) return [];
  return value.map((w) => ({ key: text(w?.key), enabled: w?.enabled === true }));
}
