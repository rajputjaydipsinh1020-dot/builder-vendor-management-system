"use client";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import type { FormState } from "@/lib/types";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Shared by every form that lives in a FormDrawer: runs the save and refreshes the page.
 * By default a successful save closes the drawer; with keepOpen it stays open and `notice` holds the
 * success message, so the admin can read it (for example "the email could not be sent").
 */
export function useDrawerForm(save: (prev: FormState, formData: FormData) => Promise<FormState>, keepOpen = false) {
  const router = useRouter();
  const [open, setOpenState] = useState(false);
  const [notice, setNotice] = useState<string>();
  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (!next) setNotice(undefined);
  };
  const [state, formAction] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await save(prev, formData);
    if (!result.error) {
      router.refresh();
      if (keepOpen) setNotice(result.success ?? "Saved.");
      else setOpen(false);
    }
    return result;
  }, {});
  /** What to show in a field: what the user typed before an error, else the saved value. */
  const value = (key: string, saved?: string | null) => state.values?.[key] ?? saved ?? undefined;
  return { open, setOpen, state, formAction, value, notice };
}
