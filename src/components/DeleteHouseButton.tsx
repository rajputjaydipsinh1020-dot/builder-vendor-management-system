"use client";
import { LoaderCircle, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteHouse } from "@/lib/api-client";
import { ConfirmDialog } from "./ConfirmDialog";
import { FormMessage } from "./FormMessage";

export function DeleteHouseButton({ id }: { id: string }) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteHouse(id); // redirects when it succeeds
      setError(result?.error);
    });
  }

  return (
    <div className="space-y-3">
      <ConfirmDialog
        title="Delete this house?"
        description="The house and its QR code are removed. This cannot be undone. A house that has invoices cannot be deleted."
        confirmLabel="Delete house"
        destructive
        onConfirm={handleConfirm}
        trigger={
          <Button type="button" variant="destructive" disabled={pending}>
            {pending ? <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden /> : <Trash2 aria-hidden />}
            {pending ? "Deleting…" : "Delete house"}
          </Button>
        }
      />
      <FormMessage state={{ error }} />
    </div>
  );
}
