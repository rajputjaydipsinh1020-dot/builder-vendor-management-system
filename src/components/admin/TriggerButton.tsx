import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

type TriggerButtonProps = { editing: boolean; addLabel: string; editLabel: string } & Omit<React.ComponentProps<typeof Button>, "children">;

/**
 * @author rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description The drawer's opener: an "Add …" button, or a pencil icon button when editing a row.
 * The remaining props are forwarded because DrawerTrigger (asChild) injects its click handler here.
 */
export function TriggerButton({ editing, addLabel, editLabel, ...props }: TriggerButtonProps) {
  return editing
    ? <Button variant="ghost" size="icon" aria-label={editLabel} {...props}><Pencil aria-hidden /></Button>
    : <Button {...props}><Plus aria-hidden />{addLabel}</Button>;
}
