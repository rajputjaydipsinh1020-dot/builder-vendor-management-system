"use client";
import { ImagePlus } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description Profile image field: a preview (the saved image or the chosen file) and a file input
 * (PNG, JPG or WebP, up to 2 MB; checked again before the upload and by the storage bucket).
 */
export function AvatarPicker({ current, name }: { current: string | null; name: string }) {
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-4">
      <Avatar className="size-16">
        <AvatarImage src={preview ?? current ?? undefined} alt="" />
        <AvatarFallback className="bg-primary-soft text-primary-ink"><ImagePlus className="size-6" aria-hidden /></AvatarFallback>
      </Avatar>
      <div className="grid flex-1 gap-2">
        <Label htmlFor="user-avatar">Profile image{name ? ` of ${name}` : ""} (optional)</Label>
        <Input id="user-avatar" name="avatar" type="file" accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0];
            setPreview(file ? URL.createObjectURL(file) : null);
          }} />
        <span className="hint">PNG, JPG or WebP, up to 2 MB.</span>
      </div>
    </div>
  );
}
