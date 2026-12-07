import { Check, Clock, Loader2, Minus, X } from "lucide-react";

import { cn } from "@/lib/utils";

export type StepState = "done" | "current" | "waiting" | "upcoming" | "failed" | "skipped";

export interface WorkflowStep {
  label: string;
  caption: string;
  state: StepState;
}

// Track colour doubles as the signal colour: the moving blip uses currentColor.
const BAR: Record<StepState, string> = {
  done: "bg-brand/30 text-brand",
  current: "bg-primary/30 text-primary",
  waiting: "bg-warning/35 text-warning",
  upcoming: "bg-border",
  failed: "bg-destructive",
  skipped: "bg-border",
};

const DOT: Record<StepState, string> = {
  done: "bg-brand-soft text-brand-strong",
  current: "bg-primary text-primary-foreground",
  waiting: "bg-warning-soft text-warning-strong ring-1 ring-warning",
  upcoming: "bg-muted text-muted-foreground",
  failed: "bg-danger-soft text-destructive",
  skipped: "bg-muted text-muted-foreground",
};

const LIVE: Record<StepState, boolean> = {
  done: true,
  current: true,
  waiting: true,
  upcoming: false,
  failed: false,
  skipped: false,
};

function StepIcon({ state, index }: { state: StepState; index: number }) {
  if (state === "done") return <Check className="size-3.5" aria-hidden />;
  if (state === "current")
    return <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden />;
  if (state === "waiting") return <Clock className="size-3.5" aria-hidden />;
  if (state === "failed") return <X className="size-3.5" aria-hidden />;
  if (state === "skipped") return <Minus className="size-3.5" aria-hidden />;
  return <span className="text-xs font-semibold">{index + 1}</span>;
}

export function WorkflowSteps({ steps, label }: { steps: WorkflowStep[]; label: string }) {
  return (
    <ol aria-label={label} className="grid gap-x-2 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, index) => {
        const live = LIVE[step.state];
        const order = { "--i": index } as React.CSSProperties;
        return (
          <li key={step.label} className="min-w-0" data-state={step.state}>
            <div
              className={cn(
                "relative h-[3px] overflow-hidden rounded-full transition-colors duration-300",
                BAR[step.state],
              )}
            >
              {live ? (
                <span aria-hidden style={order} className="signal-sweep absolute inset-0" />
              ) : null}
            </div>
            <div className="mt-4 flex items-start gap-3 pr-2">
              <span className="relative flex size-7 shrink-0">
                {step.state === "waiting" ? (
                  <span
                    aria-hidden
                    className="approval-pulse absolute inset-0 rounded-full bg-warning"
                  />
                ) : null}
                <span
                  style={order}
                  className={cn(
                    "relative flex size-7 items-center justify-center rounded-full transition-colors duration-300",
                    DOT[step.state],
                    live && "node-react",
                  )}
                >
                  <StepIcon state={step.state} index={index} />
                </span>
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  Stage {String(index + 1).padStart(2, "0")}
                </p>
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
        );
      })}
    </ol>
  );
}
