"use client";
import { Check, ClipboardCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { reviewInvoice } from "@/lib/api-client";
import type { FormState } from "@/lib/types";
import { validateReview } from "@/lib/validation";
import { ConfirmDialog } from "./ConfirmDialog";
import { FormDrawer } from "./FormDrawer";
import { FormMessage } from "./FormMessage";

type Decision = "approved" | "rejected";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description Builder approves or rejects a pending invoice in a drawer. Reject needs a reason (checked
 * before the confirm dialog opens); both decisions are confirmed in a dialog because they are final.
 */
export function ReviewForm({ invoiceId, pendingReview }: { invoiceId: string; pendingReview: boolean }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState<Decision | null>(null);
  const [clientError, setClientError] = useState<string>();
  const [busy, startTransition] = useTransition();
  const [state, formAction] = useActionState(async (prev: FormState, formData: FormData) => {
    const result = await reviewInvoice(invoiceId, prev, formData);
    if (!result.error) setOpen(false);
    router.refresh(); // show the latest status
    return result;
  }, {});

  // After a decision the page reloads and only the success message remains.
  if (!pendingReview) return <FormMessage state={{ success: state.success }} />;

  function ask(decision: Decision) {
    const remarks = String(new FormData(formRef.current!).get("remarks") ?? "");
    const invalid = validateReview(decision, remarks);
    setClientError(invalid ?? undefined);
    if (!invalid) setAsking(decision);
  }

  function send() {
    const formData = new FormData(formRef.current!);
    formData.set("decision", asking!);
    setAsking(null);
    startTransition(() => formAction(formData));
  }

  return (
    <Card className="flex-row flex-wrap items-center gap-4 border-l-4 border-l-warning px-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-warning-soft text-warning-ink ring-1 ring-warning/25">
        <ClipboardCheck className="size-5" aria-hidden />
      </span>
      <div className="min-w-48 flex-1">
        <p className="font-semibold">Awaiting your review</p>
        <p className="text-sm text-muted-foreground">Approve it to count it in your totals, or reject it with a reason.</p>
      </div>
      <FormDrawer title="Review this invoice" description="The decision is final." icon={<ClipboardCheck />}
        open={open} onOpenChange={setOpen} trigger={<Button size="lg" className="w-full sm:w-auto"><ClipboardCheck aria-hidden />Review invoice</Button>}>
        <form ref={formRef} className="space-y-5" onSubmit={(e) => e.preventDefault()}>
          <FormMessage state={clientError ? { error: clientError } : state} />
          <div className="grid gap-2">
            <Label htmlFor="review-remarks">Rejection reason (needed only to reject)</Label>
            <Textarea id="review-remarks" name="remarks" rows={4} maxLength={500} defaultValue={state.values?.remarks}
              placeholder="For example: rate does not match the purchase order" />
            <span className="hint">5 to 500 characters. The vendor sees it.</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button type="button" size="lg" disabled={busy} onClick={() => ask("approved")}><Check aria-hidden />Approve</Button>
            <Button type="button" size="lg" variant="destructive" disabled={busy} onClick={() => ask("rejected")}><X aria-hidden />Reject</Button>
          </div>
        </form>
      </FormDrawer>
      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(isOpen) => !isOpen && setAsking(null)}
        title={asking === "rejected" ? "Reject this invoice?" : "Approve this invoice?"}
        description={asking === "rejected"
          ? "The vendor will see your reason. The decision is final."
          : "The invoice will count in your purchase totals. The decision is final."}
        confirmLabel={asking === "rejected" ? "Reject invoice" : "Approve invoice"}
        destructive={asking === "rejected"}
        onConfirm={send}
      />
    </Card>
  );
}
