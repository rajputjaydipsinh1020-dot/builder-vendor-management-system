"use client";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import type { FormState } from "@/lib/types";

/** Open state given by the parent, e.g. a data table that opens the drawer for the clicked row. */
export type DrawerControl = { open: boolean; onOpenChange: (open: boolean) => void };

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-13
 * @description Shared by every form that lives in a FormDrawer: runs the save, and on success closes
 * the drawer, shows the message as a toast (a "warning" text, e.g. the e-mail could not be sent, as a
 * warning toast) and refreshes the page. Errors stay inside the drawer next to the fields.
 */
export function useDrawerForm(save: (prev: FormState, formData: FormData) => Promise<FormState>, control?: DrawerControl, initialOpen = false) {
  const router = useRouter();
  const [innerOpen, setInnerOpen] = useState(initialOpen);
  const open = control ? control.open : innerOpen;
  const setOpen = control ? control.onOpenChange : setInnerOpen;

  const [state, formAction] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await save(prev, formData);
    if (!result.error) {
      setOpen(false);
      const message = result.success ?? "Saved.";
      if (result.warning) toast.warning(result.warning);
      toast.success(message);
      router.refresh();
    }
    return result;
  }, {});
  /** What to show in a field: what the user typed before an error, else the saved value. */
  const value = (key: string, saved?: string | null) => state.values?.[key] ?? saved ?? undefined;
  return { open, setOpen, state, formAction, value };
}
