import { Workflow } from "lucide-react";

import { cn } from "@/lib/utils";

export function IntegrationCard({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-lg border border-dashed border-border bg-card p-3", className)}>
      <div className="flex items-center gap-2">
        <Workflow className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium">Browser simulation</p>
      </div>
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-brand-strong">
        <span className="size-1.5 rounded-full bg-brand" aria-hidden />
        Local to this tab
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Explore sample bookings and decisions. Refresh to reset the demo.
      </p>
    </div>
  );
}
