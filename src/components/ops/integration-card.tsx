import { Workflow } from "lucide-react";

import { cn } from "@/lib/utils";

export function IntegrationCard({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-lg border border-dashed border-border bg-card p-3", className)}>
      <div className="flex items-center gap-2">
        <Workflow className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium">n8n + Google Sheets</p>
      </div>
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-warning-strong">
        <span className="size-1.5 rounded-full bg-warning motion-safe:animate-pulse" aria-hidden />
        Connection in progress
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Valid briefs are sent to an n8n webhook. Not yet verified end to end.
      </p>
    </div>
  );
}
