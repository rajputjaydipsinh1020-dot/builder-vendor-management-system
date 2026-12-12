import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown inside a drawer after a successful save, until the admin clicks Done. */
export function DoneNotice({ message, onDone }: { message: string; onDone: () => void }) {
  return (
    <div role="status" className="grid place-items-center gap-4 py-10 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-success-soft text-success-ink"><CircleCheck className="size-7" aria-hidden /></span>
      <p className="max-w-md text-sm">{message}</p>
      <Button type="button" onClick={onDone}>Done</Button>
    </div>
  );
}
