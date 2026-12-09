import { Workflow } from "lucide-react";

import { cn } from "@/lib/utils";

export function IntegrationCard({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-lg border border-dashed border-border bg-card p-3", className)}>
      <div className="flex items-center gap-2">
        <Workflow className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium">n8n + Google Sheets</p>
      </div>
      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-brand-strong">
        <span className="size-1.5 rounded-full bg-brand" aria-hidden />
        Synthetic integration test passed · 9 Dec 2026
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Valid briefs go to n8n for a Google Sheets append. Approval stays manual in the sheet.
      </p>
    </div>
  );
}
