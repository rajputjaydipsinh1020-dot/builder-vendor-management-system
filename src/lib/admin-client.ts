// Runs in the browser. The admin forms call these functions, and these call the admin API routes.
import { createClient } from "./supabase/client";
import { send } from "./api-client";
import type { FormState } from "./types";

const str = (formData: FormData, key: string) => String(formData.get(key) ?? "");
/** Keeps what the user typed when there is an error (never a password). */
const keep = (formData: FormData, result: FormState): FormState => {
  if (!result.error) return result;
  const values: Record<string, string> = {};
  formData.forEach((value, key) => { if (typeof value === "string" && key !== "password" && key !== "perm") values[key] = value; });
  return { ...result, values };
};

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

/** Uploads the chosen image to the avatars bucket (in `folder`, e.g. the user's own id); returns its path,
 * the current one when no file was chosen, or an error. */
export async function uploadAvatar(file: FormDataEntryValue | null, current: string, folder = ""): Promise<{ path: string } | { error: string }> {
  if (!(file instanceof File) || file.size === 0) return { path: current };
  const ext = IMAGE_TYPES[file.type];
  if (!ext) return { error: "The image must be a PNG, JPG or WebP file." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "The image must be 2 MB or smaller." };
  const path = `${folder ? `${folder}/` : ""}${crypto.randomUUID()}.${ext}`;
  const { error } = await createClient().storage.from("avatars").upload(path, file, { contentType: file.type });
  return error ? { error: "Could not upload the image. Try again." } : { path };
}

/** id is null when creating. A password is sent only when creating. */
export async function saveUser(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const avatar = await uploadAvatar(formData.get("avatar"), str(formData, "currentAvatar"));
  if ("error" in avatar) return keep(formData, { error: avatar.error });
  const body = {
    email: str(formData, "email"), password: str(formData, "password"), fullName: str(formData, "fullName"),
    companyName: str(formData, "companyName"), roleId: str(formData, "roleId"), status: str(formData, "status"),
    avatarPath: avatar.path,
  };
  return keep(formData, await send(id ? `/api/admin/users/${id}` : "/api/admin/users", id ? "PATCH" : "POST", body));
}

export const resetPassword = async (id: string, _prev: FormState, formData: FormData) =>
  keep(formData, await send(`/api/admin/users/${id}/password`, "POST", { password: str(formData, "password") }));

/** The matrix checkboxes post "moduleId:rightId" values named perm. */
export async function saveRole(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  const permissions = formData.getAll("perm").map((v) => String(v).split(":")).map(([module_id, right_id]) => ({ module_id, right_id }));
  const body = { name: str(formData, "name"), kind: str(formData, "kind"), status: str(formData, "status"), permissions };
  return keep(formData, await send(id ? `/api/admin/roles/${id}` : "/api/admin/roles", id ? "PATCH" : "POST", body));
}
export const deleteRole = (id: string) => send(`/api/admin/roles/${id}`, "DELETE");

const fieldsOf = (formData: FormData) => Object.fromEntries([...formData.entries()].filter(([, v]) => typeof v === "string"));
export const saveModule = async (id: string | null, _prev: FormState, formData: FormData) =>
  keep(formData, await send(id ? `/api/admin/modules/${id}` : "/api/admin/modules", id ? "PATCH" : "POST", fieldsOf(formData)));
export const deleteModule = (id: string) => send(`/api/admin/modules/${id}`, "DELETE");
export const saveRight = async (id: string | null, _prev: FormState, formData: FormData) =>
  keep(formData, await send(id ? `/api/admin/rights/${id}` : "/api/admin/rights", id ? "PATCH" : "POST", fieldsOf(formData)));
export const deleteRight = (id: string) => send(`/api/admin/rights/${id}`, "DELETE");

/** The widgets form lists every key; the checked ones are on. */
export async function saveDashboard(roleId: string, keys: string[], _prev: FormState, formData: FormData): Promise<FormState> {
  const on = new Set(formData.getAll("widget").map(String));
  return send("/api/admin/dashboard-settings", "POST", { roleId, widgets: keys.map((key) => ({ key, enabled: on.has(key) })) });
}

export const changePassword = async (_prev: FormState, formData: FormData) =>
  send("/api/auth/change-password", "POST", { password: str(formData, "password"), confirm: str(formData, "confirm") });
