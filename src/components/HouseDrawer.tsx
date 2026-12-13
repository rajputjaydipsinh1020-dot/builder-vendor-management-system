"use client";
import { Building2, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveHouse } from "@/lib/api-client";
import type { House } from "@/lib/types";
import { DrawerActions, FormDrawer } from "./FormDrawer";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";
import { useDrawerForm, type DrawerControl } from "./use-drawer-form";

type Props = {
  house?: House;
  /** Edit from the houses table: the table opens / closes the drawer. */
  control?: DrawerControl;
  /** "Add house" opened by a link with ?new=1. */
  openOnLoad?: boolean;
};

type Value = (key: string, saved?: string | null) => string | undefined;

function HouseFields({ house, value }: { house?: House; value: Value }) {
  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="house-name">House name</Label>
        <Input id="house-name" name="name" required minLength={2} maxLength={100} defaultValue={value("name", house?.name)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="house-address">Address</Label>
        <Textarea id="house-address" name="address" autoComplete="street-address" required minLength={5} maxLength={300} rows={3} defaultValue={value("address", house?.address)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="house-notes">Notes (optional)</Label>
        <Textarea id="house-notes" name="notes" maxLength={500} rows={2} defaultValue={value("notes", house?.notes)} aria-describedby="house-notes-hint" />
        <span id="house-notes-hint" className="hint">Up to 500 characters. Only you can see notes.</span>
      </div>
    </>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-11
 * @updated 2026-12-13
 * @description "Add house" button + drawer, or the edit drawer opened from the houses table. A new
 * house opens its page (House ID + QR); an edit closes the drawer with a toast and refreshes the list.
 */
export function HouseDrawer({ house, control, openOnLoad = false }: Props) {
  const { open, setOpen, state, formAction, value } = useDrawerForm(saveHouse.bind(null, house ? house.id : null), control, openOnLoad);
  const text = house
    ? { title: "Edit house", description: house.house_code, submit: "Save changes" }
    : { title: "Add house", description: "The House ID and QR code are generated automatically.", submit: "Create house" };

  return (
    <FormDrawer title={text.title} icon={house ? <Pencil /> : <Building2 />} description={text.description}
      open={open} onOpenChange={setOpen} openParam={house ? undefined : { name: "new", open: openOnLoad }}
      trigger={control ? undefined : <Button><Plus aria-hidden />Add house</Button>}>
      <form action={formAction} className="flex flex-1 flex-col gap-5">
        <FormMessage state={state.error ? state : {}} />
        <HouseFields house={house} value={value} />
        <DrawerActions>
          <SubmitButton>{text.submit}</SubmitButton>
        </DrawerActions>
      </form>
    </FormDrawer>
  );
}
