import { ArrowLeft, SearchX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto my-8 flex max-w-lg flex-col items-center gap-3 p-8 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-card text-muted-foreground ring-1 ring-border">
        <SearchX className="size-6" aria-hidden />
      </span>
      <h2 className="text-lg font-bold">Not found</h2>
      <p className="text-muted-foreground">This page does not exist, or you do not have access to it.</p>
      <Button asChild className="mt-2"><Link href="/"><ArrowLeft aria-hidden />Go to dashboard</Link></Button>
    </div>
  );
}
