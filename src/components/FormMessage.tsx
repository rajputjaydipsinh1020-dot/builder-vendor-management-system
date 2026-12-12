import { CircleAlert, CircleCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { FormState } from "@/lib/types";

export function FormMessage({ state }: { state: FormState }) {
  if (state.error) {
    return (
      <Alert variant="destructive" className="border-destructive/25 bg-danger-soft text-danger-ink">
        <CircleAlert aria-hidden />
        <AlertDescription className="text-danger-ink">{state.error}</AlertDescription>
      </Alert>
    );
  }
  if (state.success) {
    return (
      <Alert role="status" className="border-success/30 bg-success-soft text-success-ink">
        <CircleCheck aria-hidden />
        <AlertDescription className="text-success-ink">{state.success}</AlertDescription>
      </Alert>
    );
  }
  return null;
}
