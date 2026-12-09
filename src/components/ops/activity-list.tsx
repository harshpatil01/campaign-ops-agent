import { cn } from "@/lib/utils";
import type { ActivityEntry } from "@/features/campaign-ops/store";

import { ACTIVITY_ICON } from "./status";

export function ActivityList({ entries }: { entries: ActivityEntry[] }) {
  return (
    <ol aria-label="Activity" className="divide-y divide-border">
      {entries.map((entry) => {
        const { icon: Icon, className } = ACTIVITY_ICON[entry.kind];
        return (
          <li
            key={entry.id}
            className="flex items-start gap-3 px-4 py-2.5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1"
          >
            <span
              className={cn(
                "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
                className,
              )}
            >
              <Icon className="size-3.5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{entry.title}{entry.kind === "approved" || entry.kind === "rejected" ? " · Simulated" : ""}</p>
              <p className="text-xs text-muted-foreground">{entry.detail}</p>
            </div>
            <time className="shrink-0 whitespace-nowrap font-mono text-xs text-muted-foreground">
              {entry.time}
            </time>
          </li>
        );
      })}
    </ol>
  );
}
