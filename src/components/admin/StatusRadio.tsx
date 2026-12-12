import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

/**
 * @author rajputjaydipsinh1020-dot
 * @maintainer rajputjaydipsinh1020-dot
 * @since 2026-12-12
 * @updated 2026-12-12
 * @description The Active / Inactive radio buttons used by every admin form (posts as "status").
 */
export function StatusRadio({ id, defaultValue = "active" }: { id: string; defaultValue?: string }) {
  return (
    <div className="grid gap-2">
      <span id={`${id}-label`} className="text-sm leading-none font-medium">Status</span>
      <RadioGroup name="status" defaultValue={defaultValue} className="flex gap-6" aria-labelledby={`${id}-label`}>
        {(["active", "inactive"] as const).map((value) => (
          <div key={value} className="flex items-center gap-2">
            <RadioGroupItem id={`${id}-${value}`} value={value} />
            <Label htmlFor={`${id}-${value}`} className="capitalize">{value === "inactive" ? "In active" : "Active"}</Label>
          </div>
        ))}
      </RadioGroup>
    </div>
  );
}
