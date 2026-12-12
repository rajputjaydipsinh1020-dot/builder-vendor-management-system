"use client";
import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveHouse } from "@/lib/api-client";
import type { House } from "@/lib/types";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-12
 * @description One form for both "new house" and "edit house", shown inside a FormDrawer;
 * a successful save opens the house page (which also closes the drawer).
 */
export function HouseForm({ house }: { house?: House }) {
  const [state, formAction] = useActionState(saveHouse.bind(null, house?.id ?? null), {});
  const value = (field: "name" | "address" | "notes") => state.values?.[field] ?? house?.[field] ?? "";

  return (
    <form action={formAction} className="space-y-5">
      <FormMessage state={state} />
      <div className="grid gap-2">
        <Label htmlFor="house-name">House name</Label>
        <Input id="house-name" name="name" required minLength={2} maxLength={100} defaultValue={value("name")} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="house-address">Address</Label>
        <Textarea id="house-address" name="address" autoComplete="street-address" required minLength={5} maxLength={300} rows={3} defaultValue={value("address")} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="house-notes">Notes (optional)</Label>
        <Textarea id="house-notes" name="notes" maxLength={500} rows={2} defaultValue={value("notes")} aria-describedby="house-notes-hint" />
        <span id="house-notes-hint" className="hint">Up to 500 characters. Only you can see notes.</span>
      </div>
      <div className="sticky -bottom-5 -mx-5 border-t bg-background/95 px-5 py-4 backdrop-blur-sm">
        <SubmitButton className="w-full">{house ? "Save changes" : "Create house"}</SubmitButton>
      </div>
    </form>
  );
}
