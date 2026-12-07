import { Check, Clock, Loader2, Minus, X } from "lucide-react";

import { cn } from "@/lib/utils";

export type StepState = "done" | "current" | "waiting" | "upcoming" | "failed" | "skipped";

export interface WorkflowStep {
  label: string;
  caption: string;
  state: StepState;
}

const BAR: Record<StepState, string> = {
  done: "bg-brand",
  current: "bg-primary motion-safe:animate-pulse",
  waiting: "bg-warning",
  upcoming: "bg-border",
  failed: "bg-destructive",
  skipped: "bg-border",
};

const DOT: Record<StepState, string> = {
  done: "bg-brand-soft text-brand-strong",
  current: "bg-primary text-primary-foreground",
  waiting: "bg-warning-soft text-warning-strong",
  upcoming: "bg-muted text-muted-foreground",
  failed: "bg-danger-soft text-destructive",
  skipped: "bg-muted text-muted-foreground",
};

function StepIcon({ state, index }: { state: StepState; index: number }) {
  if (state === "done") return <Check className="size-3.5" aria-hidden />;
  if (state === "current")
    return <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden />;
  if (state === "waiting")
    return <Clock className="size-3.5 motion-safe:animate-pulse" aria-hidden />;
  if (state === "failed") return <X className="size-3.5" aria-hidden />;
  if (state === "skipped") return <Minus className="size-3.5" aria-hidden />;
  return <span className="text-xs font-semibold">{index + 1}</span>;
}

export function WorkflowSteps({ steps, label }: { steps: WorkflowStep[]; label: string }) {
  return (
    <ol aria-label={label} className="grid gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, index) => (
        <li key={step.label} className="min-w-0" data-state={step.state}>
          <div className={cn("h-1 rounded-full transition-colors duration-300", BAR[step.state])} />
          <div className="mt-3 flex items-start gap-2.5">
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
                DOT[step.state],
              )}
            >
              <StepIcon state={step.state} index={index} />
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  "text-sm font-medium leading-6",
                  (step.state === "upcoming" || step.state === "skipped") &&
                    "text-muted-foreground",
                )}
              >
                {step.label}
              </p>
              <p className="text-xs text-muted-foreground">{step.caption}</p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
