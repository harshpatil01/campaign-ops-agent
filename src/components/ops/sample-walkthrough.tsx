import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Clock, Play, RotateCw } from "lucide-react";

import { ChecksList, ExtractedFields } from "@/components/ops/checks";
import { Panel } from "@/components/ops/status";
import { WorkflowSteps, type StepState } from "@/components/ops/workflow-steps";
import { Button } from "@/components/ui/button";
import {
  DEMO_DATE,
  VALID_SAMPLE,
  formatDate,
  formatMoney,
  parseBrief,
  validateBrief,
} from "@/features/campaign-ops/brief";
import { VALID_FORM } from "@/features/campaign-ops/brief-form";

// Rule: this walkthrough is offline. It only replays the fixed Fjord & Field sample
// through the same pure rules; it must never import or call the n8n server function,
// touch DemoProvider, or show the live public-log success or link.
const BRIEF = parseBrief(VALID_SAMPLE);
const CHECKS = validateBrief(BRIEF, { demoDate: DEMO_DATE });

export const SAMPLE_STEP_MS = 900;
const LAST = 3;
const STEPS = [
  { label: "Extract fields", running: "Reading the sample brief", done: "Fields extracted" },
  { label: "Validate", running: "Running fixed rules", done: `${CHECKS.length} of ${CHECKS.length} checks passed` },
  { label: "Booking prepared", running: "Preparing booking details", done: "Prepared, simulated" },
  { label: "Owner review", running: "Waiting", done: "Pending, simulated" },
] as const;

export function SampleWalkthrough({ onGoLive }: { onGoLive: () => void }) {
  // -1 is the start state; LAST is the resting "owner review pending" state.
  const [stage, setStage] = useState(-1);
  const playing = stage >= 0 && stage < LAST;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setStage(stage + 1), SAMPLE_STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, stage]);

  const stepState = (index: number): StepState => {
    if (stage < 0) return "upcoming";
    if (index < stage) return "done";
    if (index > stage) return "upcoming";
    return index === LAST ? "waiting" : "current";
  };
  const caption = (index: number): string => {
    const item = STEPS[index];
    if (!item) return "";
    const state = stepState(index);
    if (state === "done" || state === "waiting") return item.done;
    return state === "current" ? item.running : "Waiting";
  };

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
      <Panel
        title="Sample brief"
        action={<span className="text-xs text-muted-foreground">Read-only</span>}
      >
        <div className="space-y-4 p-4">
          <pre
            tabIndex={0}
            aria-label="Fjord & Field sample brief text"
            className="max-h-72 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-muted/50 p-3 font-mono text-xs leading-relaxed outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            {VALID_SAMPLE}
          </pre>
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={playing}
            onClick={() => setStage(0)}
          >
            {stage === LAST ? <RotateCw aria-hidden /> : <Play aria-hidden />}
            {playing ? "Playing walkthrough" : stage === LAST ? "Replay walkthrough" : "Play sample walkthrough"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Simulated walkthrough of fictional data. Nothing is sent to n8n or written to any sheet.
          </p>
        </div>
      </Panel>

      <div className="space-y-4">
        <Panel
          title="Simulated walkthrough"
          action={
            <span className="rounded-full border border-warning/50 bg-warning-soft px-2 py-0.5 text-[11px] font-medium text-warning-strong">
              Not a real submission
            </span>
          }
        >
          <div className="px-4 py-4" role="status" aria-live="polite">
            <WorkflowSteps
              label="Sample walkthrough progress"
              steps={STEPS.map((item, index) => ({
                label: item.label,
                caption: caption(index),
                state: stepState(index),
              }))}
            />
          </div>
        </Panel>

        {stage === LAST && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-warning/50 bg-warning-soft px-4 py-3 motion-safe:animate-in motion-safe:fade-in"
          >
            <Clock className="size-5 shrink-0 text-warning-strong" aria-hidden />
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold">Owner review pending · simulated</p>
              <p className="text-sm text-muted-foreground">
                Walkthrough complete. No brief was submitted, no log entry exists, and no one is
                reviewing it.
              </p>
              <Button type="button" size="sm" variant="outline" className="mt-1.5" onClick={onGoLive}>
                Try the live workflow <ArrowRight aria-hidden />
              </Button>
            </div>
          </div>
        )}

        {stage >= 2 && (
          <Panel
            title="Booking prepared"
            className="motion-safe:animate-in motion-safe:fade-in"
            action={<span className="text-xs text-muted-foreground">Simulated · no ID assigned</span>}
          >
            <div className="space-y-3 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 className="size-4 shrink-0 text-brand-strong" aria-hidden />
                <span className="min-w-0">
                  {BRIEF.client} · {BRIEF.campaign}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                {BRIEF.startDate ? formatDate(BRIEF.startDate) : ""} to{" "}
                {BRIEF.endDate ? formatDate(BRIEF.endDate) : ""} ·{" "}
                {formatMoney(BRIEF.currency, BRIEF.budget)}
              </p>
              <ul className="divide-y divide-border rounded-md border border-border text-sm">
                {BRIEF.placements.map((placement) => (
                  <li
                    key={placement.name}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-1.5"
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{placement.name}</span>
                      <span className="block text-xs text-muted-foreground">{placement.format}</span>
                    </span>
                    <span className="shrink-0 font-mono text-xs">
                      {formatMoney(BRIEF.currency, placement.budget)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
        )}

        {stage >= 1 && (
          <Panel
            title="Validation checks"
            className="motion-safe:animate-in motion-safe:fade-in"
            action={
              <span className="text-xs text-muted-foreground">
                {CHECKS.filter((check) => check.status === "pass").length} of {CHECKS.length} passed
              </span>
            }
          >
            <ChecksList checks={CHECKS} />
          </Panel>
        )}

        {stage >= 0 && (
          <Panel title="Extracted fields" className="motion-safe:animate-in motion-safe:fade-in">
            <ExtractedFields brief={BRIEF} />
            <dl className="border-t border-border px-4 py-3">
              <dt className="text-xs text-muted-foreground">KPI</dt>
              <dd className="text-sm font-medium">{VALID_FORM.kpi}</dd>
            </dl>
          </Panel>
        )}

        {stage < 0 && (
          <p className="rounded-lg border border-dashed border-border bg-card px-5 py-6 text-center text-sm text-muted-foreground">
            Play the walkthrough to see each stage with the Fjord &amp; Field sample.
          </p>
        )}
      </div>
    </div>
  );
}
