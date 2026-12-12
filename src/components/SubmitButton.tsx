"use client";
import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/** Disables itself while the form is being sent, which also stops double clicks. */
export function SubmitButton({
  children,
  pendingText = "Saving…",
  className,
  variant = "default",
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  variant?: "default" | "destructive" | "outline";
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} className={className} disabled={pending}>
      {pending && <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden />}
      {pending ? pendingText : children}
    </Button>
  );
}
