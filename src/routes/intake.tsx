import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Ban, CheckCircle2, Loader2, Play, RotateCw, Sparkles, Unplug } from "lucide-react";

import { ChecksList, ExtractedFields } from "@/components/ops/checks";
import { Panel, SyntheticTag } from "@/components/ops/status";
import { WorkflowSteps, type StepState } from "@/components/ops/workflow-steps";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DEMO_DATE,
  INVALID_SAMPLE,
  SUPPORTED_FORMATS,
  VALID_SAMPLE,
  isValid,
  parseBrief,
  validateBrief,
  type ExtractedBrief,
  type ValidationCheck,
} from "@/features/campaign-ops/brief";
import {
  DELIVERY_MESSAGE,
  MAX_BRIEF_LENGTH,
  type DeliveryFailure,
  type DeliveryResult,
} from "@/features/campaign-ops/delivery";
import { useDemo } from "@/features/campaign-ops/store";
import { submitBrief } from "@/lib/n8n-intake.functions";
import { cn } from "@/lib/utils";

const description =
  "Paste a synthetic campaign brief and watch it get extracted, validated, sent to an n8n workflow and queued for review.";

export const Route = createFileRoute("/intake")({
  head: () => ({
    meta: [
      { title: "Brief intake · Campaign Ops Agent" },
      { name: "description", content: description },
      { property: "og:title", content: "Brief intake · Campaign Ops Agent" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IntakePage,
});

function IntakePage() {
  const { state } = useDemo();
  return <Intake key={state.epoch} />;
}

type Phase = "idle" | "running" | "queued" | "blocked" | "failed";
interface Run {
  text: string;
  brief: ExtractedBrief;
  checks: ValidationCheck[];
}

const STEP_MS = 750;
const STEPS = [
  { label: "Read brief", running: "Reading brief text", done: "Brief received" },
  { label: "Extract fields", running: "Extracting fields", done: "Fields extracted" },
  { label: "Validate", running: "Running fixed rules", done: "All checks passed" },
  { label: "Send and queue", running: "Sending to n8n workflow", done: "Sent, pending review" },
] as const;

function Intake() {
  const { queueBrief, recordBlocked } = useDemo();
  const [text, setText] = useState(VALID_SAMPLE);
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0);
  const [run, setRun] = useState<Run | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [failure, setFailure] = useState<DeliveryFailure | null>(null);
  const send = useServerFn(submitBrief);
  // One request per run, even if this effect runs more than once for it.
  const request = useRef<{ run: Run; result: Promise<DeliveryResult> } | null>(null);

  useEffect(() => {
    if (phase !== "running" || !run) return;
    if (step === 3) {
      let cancelled = false;
      if (request.current?.run !== run) {
        request.current = {
          run,
          result: send({ data: { text: run.text } }).catch(
            (): DeliveryResult => ({ ok: false, reason: "unreachable" }),
          ),
        };
      }
      void request.current.result.then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setBookingId(queueBrief(run.brief, run.checks));
          setPhase("queued");
        } else {
          setFailure(result.reason);
          setPhase("failed");
        }
      });
      return () => {
        cancelled = true;
      };
    }
    const timer = setTimeout(() => {
      if (step < 2) {
        setStep(step + 1);
      } else if (isValid(run.checks)) {
        setStep(3);
      } else {
        recordBlocked(run.brief, run.checks);
        setPhase("blocked");
      }
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [phase, step, run, queueBrief, recordBlocked, send]);

  const start = () => {
    const brief = parseBrief(text);
    setRun({ text, brief, checks: validateBrief(brief, { demoDate: DEMO_DATE }) });
    setBookingId(null);
    setFailure(null);
    setStep(0);
    setPhase("running");
  };

  const load = (sample: string) => {
    setText(sample);
    setPhase("idle");
    setRun(null);
  };

  const failed = run ? run.checks.filter((check) => check.status === "fail") : [];
  const stepState = (index: number): StepState => {
    if (phase === "queued") return "done";
    if (phase === "blocked") return index < 2 ? "done" : index === 2 ? "failed" : "skipped";
    if (phase === "failed") return index < 3 ? "done" : "failed";
    return index < step ? "done" : index === step ? "current" : "upcoming";
  };
  const caption = (index: number): string => {
    const item = STEPS[index];
    if (!item) return "";
    const current = stepState(index);
    if (current === "current") return item.running;
    if (current === "failed" && phase === "failed") return "Not sent, not queued";
    if (current === "failed")
      return `${failed.length} ${failed.length === 1 ? "issue" : "issues"} found`;
    if (current === "skipped") return "Skipped, not queued";
    if (current === "done")
      return index === 3 && bookingId ? `${bookingId} pending review` : item.done;
    return "Waiting";
  };

  const running = phase === "running";
  const showFields = run !== null && (phase !== "running" || step >= 2);
  const showChecks = run !== null && (phase !== "running" || step >= 3);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-2 pt-2 sm:pt-4">
        <div className="space-y-2">
          <h1 className="font-display text-4xl leading-none tracking-tight sm:text-5xl">Brief intake</h1>
          <p className="text-sm text-muted-foreground">
            Paste a brief. Fields are extracted, checked by fixed rules, then queued for a person to
            approve.
          </p>
        </div>
        <SyntheticTag />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-5">
        <Panel title="Synthetic brief" className="lg:col-span-2">
          <div className="space-y-3 p-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Sample briefs">
              {[
                { name: "Valid sample", sample: VALID_SAMPLE },
                { name: "Invalid sample", sample: INVALID_SAMPLE },
              ].map((item) => (
                <button
                  key={item.name}
                  type="button"
                  disabled={running}
                  aria-pressed={text === item.sample}
                  onClick={() => load(item.sample)}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-xs font-medium outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                    text === item.sample
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card hover:bg-accent",
                  )}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brief-text">Brief text</Label>
              <Textarea
                id="brief-text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                disabled={running}
                rows={12}
                maxLength={MAX_BRIEF_LENGTH}
                spellCheck={false}
                className="resize-y font-mono text-xs leading-relaxed"
              />
            </div>
            <Button
              onClick={start}
              disabled={running || text.trim() === ""}
              className="w-full sm:w-auto"
            >
              {running ? (
                <Loader2 className="motion-safe:animate-spin" aria-hidden />
              ) : (
                <Play aria-hidden />
              )}
              {running ? (step === 3 ? "Sending to n8n workflow" : "Running demo workflow") : "Run demo workflow"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Supported formats: {SUPPORTED_FORMATS.join(", ")}. Valid briefs go to n8n for a Google
              Sheets append. Approval stays manual in the sheet; decisions are not synced back.
            </p>
          </div>
        </Panel>

        <div className="space-y-4 lg:col-span-3">
          {phase === "idle" ? (
            <section className="rounded-lg border border-dashed border-border bg-card px-5 py-8 text-center">
              <span className="mx-auto flex size-9 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
                <Sparkles className="size-4" aria-hidden />
              </span>
              <h2 className="mt-3 text-base font-semibold">Try the demo</h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Run the valid sample to send it to the n8n workflow and create a pending booking, or
                the invalid sample to see it blocked.
              </p>
              <ol className="mx-auto mt-4 grid max-w-md gap-2 text-left text-sm sm:grid-cols-2">
                {STEPS.map((item, index) => (
                  <li
                    key={item.label}
                    className="flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5"
                  >
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                      {index + 1}
                    </span>
                    {item.label}
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            <>
              <Panel title="Workflow run">
                <div className="px-4 py-4" role="status" aria-live="polite">
                  <WorkflowSteps
                    label="Demo workflow progress"
                    steps={STEPS.map((item, index) => ({
                      label: item.label,
                      caption: caption(index),
                      state: stepState(index),
                    }))}
                  />
                </div>
              </Panel>

              {phase === "queued" && (
                <div
                  role="status"
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-brand/40 bg-brand-soft px-4 py-3 motion-safe:animate-in motion-safe:fade-in"
                >
                  <CheckCircle2 className="size-5 shrink-0 text-brand-strong" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      {bookingId} sent to the n8n workflow and queued as Pending review
                    </p>
                    <p className="text-xs text-muted-foreground">
                      A person still has to approve it.
                    </p>
                  </div>
                  <Button asChild size="sm">
                    <Link to="/queue">
                      Open booking queue <ArrowRight aria-hidden />
                    </Link>
                  </Button>
                </div>
              )}

              {phase === "blocked" && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-danger-soft px-4 py-3 motion-safe:animate-in motion-safe:fade-in"
                >
                  <p className="flex items-center gap-2 text-sm font-semibold text-destructive">
                    <Ban className="size-4 shrink-0" aria-hidden />
                    Blocked at validation. Not added to the queue.
                  </p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-9 text-sm">
                    {failed.map((check) => (
                      <li key={check.id}>{check.detail}</li>
                    ))}
                  </ul>
                </div>
              )}

              {phase === "failed" && failure && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/30 bg-danger-soft px-4 py-3 motion-safe:animate-in motion-safe:fade-in"
                >
                  <Unplug className="size-5 shrink-0 text-destructive" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-destructive">
                      Not sent. Not added to the queue.
                    </p>
                    <p className="text-sm">{DELIVERY_MESSAGE[failure]}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={start}>
                    <RotateCw aria-hidden /> Try again
                  </Button>
                </div>
              )}

              {showFields && run && (
                <Panel
                  title="Extracted fields"
                  className="motion-safe:animate-in motion-safe:fade-in"
                >
                  <ExtractedFields brief={run.brief} />
                </Panel>
              )}

              {showChecks && run && (
                <Panel
                  title="Validation checks"
                  className="motion-safe:animate-in motion-safe:fade-in"
                  action={
                    <span className="text-xs text-muted-foreground">
                      {run.checks.length - failed.length} of {run.checks.length} passed
                    </span>
                  }
                >
                  <ChecksList checks={run.checks} />
                </Panel>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
