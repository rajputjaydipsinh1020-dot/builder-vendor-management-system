"use client";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Card className="mx-auto my-8 max-w-lg items-center gap-3 p-8 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-danger-soft text-destructive">
        <TriangleAlert className="size-6" aria-hidden />
      </span>
      <h2 className="text-lg font-bold">Something went wrong</h2>
      <p className="text-muted-foreground">We could not load this page. Check your connection and try again.</p>
      <Button className="mt-2" onClick={reset}><RotateCcw aria-hidden />Try again</Button>
    </Card>
  );
}
