import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Clock, Play, RotateCw } from "lucide-react";

import { BriefFormFields } from "@/components/ops/brief-form";
import { ChecksList, ExtractedFields } from "@/components/ops/checks";
import { Panel } from "@/components/ops/status";
import { WorkflowSteps, type StepState } from "@/components/ops/workflow-steps";
import { Button } from "@/components/ui/button";
import {
  DEMO_DATE,
  formatDate,
  formatMoney,
  parseBrief,
  validateBrief,
} from "@/features/campaign-ops/brief";
import { VALID_FORM, marketMissing, serializeBrief } from "@/features/campaign-ops/brief-form";

// Rule: this walkthrough is offline. It runs the synthetic form snapshot
// through the same pure rules; it must never import or call the n8n server function,
// touch DemoProvider, or show the live public-log success or link.

export const SAMPLE_STEP_MS = 900;
const LAST = 3;
const STEPS = [
  { label: "Extract fields", running: "Reading the sample brief", done: "Fields extracted" },
  { label: "Validate", running: "Running fixed rules", done: "Checks passed" },
  { label: "Booking prepared", running: "Preparing booking details", done: "Prepared, simulated" },
  { label: "Owner review", running: "Waiting", done: "Pending, simulated" },
] as const;

export function SampleWalkthrough({ onGoLive }: { onGoLive: () => void }) {
  // -1 is the start state; LAST is the resting "owner review pending" state.
  const [stage, setStage] = useState(-1);
  const [form, setForm] = useState(VALID_FORM);
  const [snapshot, setSnapshot] = useState(VALID_FORM);
  const brief = parseBrief(serializeBrief(snapshot));
  const checks = validateBrief(brief, { demoDate: DEMO_DATE });
  const valid = checks.every((check) => check.status === "pass");
  const blocked = stage === 1 && !valid;
  const playing = stage >= 0 && stage < LAST && !blocked;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setStage(stage + 1), SAMPLE_STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, stage]);

  const stepState = (index: number): StepState => {
    if (stage < 0) return "upcoming";
    if (blocked && index === 1) return "failed";
    if (blocked && index > 1) return "skipped";
    if (index < stage) return "done";
    if (index > stage) return "upcoming";
    return index === LAST ? "waiting" : "current";
  };
  const caption = (index: number): string => {
    const item = STEPS[index];
    if (!item) return "";
    const state = stepState(index);
    if (state === "failed") return "Blocked · sample only";
    if (state === "skipped") return "Not prepared";
    if (index === 1 && state === "done") return `${checks.length} of ${checks.length} checks passed`;
    if (state === "done" || state === "waiting") return item.done;
    return state === "current" ? item.running : "Waiting";
  };

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
      <Panel title="Sample brief" action={<span className="text-xs text-muted-foreground">Synthetic · local only</span>}>
        <form
          className="space-y-4 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (playing || marketMissing(form)) return;
            setSnapshot(form);
            setStage(0);
          }}
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="max-w-full"
            onClick={() => {
              setForm(VALID_FORM);
              setSnapshot(VALID_FORM);
              setStage(-1);
            }}
          >
            <RotateCw aria-hidden /> Restore Fjord &amp; Field sample
          </Button>
          <BriefFormFields form={form} onChange={(next) => { setForm(next); setStage(-1); }} disabled={playing} />
          <Button type="submit" size="lg" className="w-full" disabled={playing}>
            {stage === LAST ? <RotateCw aria-hidden /> : <Play aria-hidden />}
            {playing ? "Playing walkthrough" : stage === LAST ? "Replay walkthrough" : "Play sample walkthrough"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Simulated walkthrough of fictional data. Nothing is sent to n8n or written to any sheet.
          </p>
        </form>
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

        {blocked && (<p role="alert" className="rounded-lg border border-destructive/40 bg-danger-soft px-4 py-3 text-sm">Blocked at validation. Fix the sample fields and replay; nothing was submitted.</p>)}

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
                  {brief.client} · {brief.campaign}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                {brief.startDate ? formatDate(brief.startDate) : ""} to{" "}
                {brief.endDate ? formatDate(brief.endDate) : ""} ·{" "}
                {formatMoney(brief.currency, brief.budget)}
              </p>
              <ul className="divide-y divide-border rounded-md border border-border text-sm">
                {brief.placements.map((placement) => (
                  <li
                    key={placement.name}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-1.5"
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{placement.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {placement.format}
                        {placement.impressions !== null &&
                          ` · ${placement.impressions.toLocaleString("en-US")} booked impressions`}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-xs">
                      {formatMoney(brief.currency, placement.budget)}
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
                {checks.filter((check) => check.status === "pass").length} of {checks.length} passed
              </span>
            }
          >
            <ChecksList checks={checks} />
          </Panel>
        )}

        {stage >= 0 && (
          <Panel title="Extracted fields" className="motion-safe:animate-in motion-safe:fade-in">
            <ExtractedFields brief={brief} />
            <dl className="border-t border-border px-4 py-3">
              <dt className="text-xs text-muted-foreground">KPI</dt>
              <dd className="text-sm font-medium">{snapshot.kpi}</dd>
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
