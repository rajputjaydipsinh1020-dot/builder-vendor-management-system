// Runs in the browser: the My profile forms call these, and these call /api/profile.
import { uploadAvatar } from "./admin-client";
import { send } from "./api-client";
import type { FormState } from "./types";

const str = (formData: FormData, key: string) => String(formData.get(key) ?? "");

/** Uploads a new photo into the user's own folder first (storage policy), then saves the fields. */
export async function saveProfile(userId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const values = { fullName: str(formData, "fullName"), companyName: str(formData, "companyName") };
  const avatar = await uploadAvatar(formData.get("avatar"), str(formData, "currentAvatar"), userId);
  if ("error" in avatar) return { error: avatar.error, values };
  const result = await send("/api/profile", "PATCH", { ...values, avatarPath: avatar.path });
  return result.error ? { ...result, values } : result;
}

/** Never keeps any of the three passwords after an error. */
export const changeOwnPassword = (_prev: FormState, formData: FormData) =>
  send("/api/profile/password", "POST", {
    currentPassword: str(formData, "currentPassword"), password: str(formData, "password"), confirm: str(formData, "confirm"),
  });
