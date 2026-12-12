"use client";
import { LoaderCircle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteModule, deleteRight, deleteRole } from "@/lib/admin-client";
import { ConfirmDialog } from "../ConfirmDialog";
import { FormMessage } from "../FormMessage";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description A "delete" icon button with an are-you-sure dialog; refreshes the list on success and
 * shows the reason when the database refuses (for example a role that still has users).
 */
const DELETE = { role: deleteRole, module: deleteModule, right: deleteRight };

export function DeleteAction({ entity, id, label }: { entity: keyof typeof DELETE; id: string; label: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await DELETE[entity](id);
      setError(result.error);
      if (!result.error) router.refresh();
    });
  }

  return (
    <>
      <ConfirmDialog title={`Delete ${label}?`} description="This cannot be undone." confirmLabel="Delete" destructive onConfirm={confirm}
        trigger={
          <Button type="button" variant="ghost" size="icon" disabled={pending} aria-label={`Delete ${label}`}>
            {pending ? <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden /> : <Trash2 className="text-destructive" aria-hidden />}
          </Button>
        } />
      {error && <div role="alert" className="basis-full"><FormMessage state={{ error }} /></div>}
    </>
  );
}
