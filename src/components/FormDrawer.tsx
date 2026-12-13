"use client";
import { X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

const WIDE_SCREEN = "(min-width: 640px)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE_SCREEN);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Right-hand drawer on tablets / desktops, bottom sheet on phones (false while server-rendering). */
const useWideScreen = () => useSyncExternalStore(subscribe, () => window.matchMedia(WIDE_SCREEN).matches, () => false);

// Tablets and desktops: the drawer is 60% of the screen wide. Phones: a full-width bottom sheet.
const WIDTH = "data-[vaul-drawer-direction=right]:sm:w-[60vw] data-[vaul-drawer-direction=right]:sm:max-w-none";

type FormDrawerProps = {
  title: string;
  description?: string;
  /** An icon element, e.g. <Building2 />. An element (not the component) so Server Components can pass it. */
  icon?: React.ReactNode;
  /** The button that opens the drawer. */
  trigger?: React.ReactNode;
  /** Open on first render (e.g. a link with ?new=1); the parameter is removed from the address when it closes. */
  openParam?: { name: string; open: boolean };
  /** Optional control from the form inside, e.g. to close it after a successful save. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
};

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-13
 * @description shadcn Drawer that holds every form after login (house, invoice, payment, review), laid out
 * like the SEPL sheets: fixed header (title, description, close), scrolling fields, and a fixed footer
 * (DrawerActions: Cancel + the form's buttons). Opened by a trigger, a URL flag or the parent.
 */
export function FormDrawer({ title, description, icon, trigger, openParam, open, onOpenChange, children }: FormDrawerProps) {
  const wide = useWideScreen();
  const [innerOpen, setInnerOpen] = useState(openParam?.open ?? false);
  const isOpen = open ?? innerOpen;

  function change(next: boolean) {
    setInnerOpen(next);
    onOpenChange?.(next);
    if (!next && openParam?.open) {
      const url = new URL(window.location.href);
      url.searchParams.delete(openParam.name);
      window.history.replaceState(null, "", url);
    }
  }

  return (
    // handleOnly: dragging inside the form (selecting text, scrolling) never closes it by accident.
    <Drawer direction={wide ? "right" : "bottom"} open={isOpen} onOpenChange={change} handleOnly repositionInputs={false}>
      {trigger && <DrawerTrigger asChild>{trigger}</DrawerTrigger>}
      <DrawerContent className={cn("bg-background data-[vaul-drawer-direction=bottom]:max-h-[92dvh]", WIDTH)}>
        {/* Plain div: shadcn DrawerHeader centres text on bottom sheets and narrows the gap at md. */}
        <div data-slot="drawer-header" className="flex items-start gap-3 border-b bg-card px-5 py-4 text-left">
          {icon && (
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-ink [&_svg]:size-5" aria-hidden>
              {icon}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <DrawerTitle className="text-lg font-semibold tracking-tight">{title}</DrawerTitle>
            {description && <DrawerDescription className="mt-0.5">{description}</DrawerDescription>}
          </div>
          <DrawerClose asChild>
            <Button variant="ghost" size="icon" className="-mt-1 -mr-2 shrink-0" aria-label="Close">
              <X className="size-5" aria-hidden />
            </Button>
          </DrawerClose>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-5">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description Last element of a drawer form: footer fixed to the bottom of the drawer with Cancel and the
 * form's own buttons on the right (full width on phones). The form needs "flex flex-1 flex-col gap-5" so a
 * short form still puts the footer at the bottom.
 */
export function DrawerActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky -bottom-5 z-10 -mx-5 mt-auto -mb-5 flex flex-col-reverse gap-2 border-t bg-card px-5 py-3 sm:flex-row sm:justify-end">
      <DrawerClose asChild>
        <Button type="button" variant="outline">Cancel</Button>
      </DrawerClose>
      {children}
    </div>
  );
}
