"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { deleteModule, deleteRight, deleteRole } from "@/lib/admin-client";
import { deleteHouse } from "@/lib/api-client";
import type { FormState } from "@/lib/types";
import { ConfirmDialog } from "../ConfirmDialog";

const DELETE: Record<string, (id: string) => Promise<FormState>> = {
  role: deleteRole, module: deleteModule, right: deleteRight, house: deleteHouse,
};
export type DeletableEntity = "role" | "module" | "right" | "house";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description The are-you-sure dialog behind a table's delete icon. On success: toast + refresh the list;
 * when the server refuses (no right, a house with invoices, a role with users) the reason is a toast.
 */
export function DeleteConfirm({ entity, target, onClose, note }: {
  entity: DeletableEntity;
  target: { id: string; label: string } | null;
  onClose: () => void;
  note?: string;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  function confirm() {
    if (!target) return;
    startTransition(async () => {
      const result = await DELETE[entity](target.id);
      if (result.error) toast.error(result.error);
      else {
        toast.success(result.success ?? `${target.label} deleted.`);
        router.refresh();
      }
    });
  }

  return (
    <ConfirmDialog open={!!target} onOpenChange={(open) => !open && onClose()} title={`Delete ${target?.label ?? ""}?`}
      description={note ?? "This cannot be undone."} confirmLabel="Delete" destructive onConfirm={confirm} />
  );
}
