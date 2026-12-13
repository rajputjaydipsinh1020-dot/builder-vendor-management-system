"use client";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-13
 * @updated 2026-12-13
 * @description A password input with an eye button that shows / hides what was typed. Takes every
 * normal input prop (name, autoComplete, value, onChange…); starts hidden unless defaultVisible.
 */
export function PasswordInput({ className, defaultVisible = false, ...props }: Omit<React.ComponentProps<typeof Input>, "type"> & { defaultVisible?: boolean }) {
  const [visible, setVisible] = useState(defaultVisible);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn("pr-11", className)} />
      <button type="button" onClick={() => setVisible((v) => !v)} aria-pressed={visible}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <Icon className="size-4" aria-hidden />
      </button>
    </div>
  );
}
