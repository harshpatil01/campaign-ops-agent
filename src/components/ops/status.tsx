import { Ban, CheckCircle2, Clock, Inbox, XCircle, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ActivityKind, BookingStatus } from "@/features/campaign-ops/store";

const STATUS: Record<BookingStatus, { label: string; icon: LucideIcon; className: string }> = {
  pending: {
    label: "Demo pending",
    icon: Clock,
    className: "bg-warning-soft text-warning-strong",
  },
  approved: { label: "Demo approved", icon: CheckCircle2, className: "bg-brand-soft text-brand-strong" },
  rejected: { label: "Demo rejected", icon: XCircle, className: "bg-danger-soft text-destructive" },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const { label, icon: Icon, className } = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium transition-colors duration-300",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}

export const ACTIVITY_ICON: Record<ActivityKind, { icon: LucideIcon; className: string }> = {
  queued: { icon: Inbox, className: "bg-warning-soft text-warning-strong" },
  blocked: { icon: Ban, className: "bg-danger-soft text-destructive" },
  approved: { icon: CheckCircle2, className: "bg-brand-soft text-brand-strong" },
  rejected: { icon: XCircle, className: "bg-danger-soft text-destructive" },
};

export function SyntheticTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground",
        className,
      )}
    >
      Synthetic data
    </span>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("paper rounded-lg border border-border bg-card", className)}>
      <header className="flex min-h-11 items-center justify-between gap-3 border-b border-border px-4 py-2">
        <h2 className="truncate font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {title}
        </h2>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>
      {children}
    </section>
  );
}
