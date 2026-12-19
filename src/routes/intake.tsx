import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Ban,
  CheckCircle2,
  ClipboardPaste,
  Compass,
  ExternalLink,
  ListChecks,
  Loader2,
  Play,
  RotateCw,
  Send,
  Sparkles,
  Unplug,
} from "lucide-react";

import { BriefFormFields } from "@/components/ops/brief-form";
import { ChecksList, ExtractedFields } from "@/components/ops/checks";
import { SampleWalkthrough } from "@/components/ops/sample-walkthrough";
import { Panel, SyntheticTag } from "@/components/ops/status";
import { WorkflowSteps, type StepState } from "@/components/ops/workflow-steps";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DEMO_DATE,
  formatMoney,
  FORMAT_FAMILIES,
  INVALID_SAMPLE,
  VALID_SAMPLE,
  isValid,
  parseBrief,
  validateBrief,
  type ExtractedBrief,
  type ValidationCheck,
} from "@/features/campaign-ops/brief";
import { VALID_FORM, marketMissing, serializeBrief, type BriefForm } from "@/features/campaign-ops/brief-form";
import {
  DELIVERY_MESSAGE,
  MAX_BRIEF_LENGTH,
  PUBLIC_LOG_URL,
  type DeliveryAccepted,
  type DeliveryFailure,
  type DeliveryResult,
} from "@/features/campaign-ops/delivery";
import { useDemo } from "@/features/campaign-ops/store";
import { submitBrief } from "@/lib/n8n-intake.functions";
import { cn } from "@/lib/utils";

const description =
  "Fill in or paste a synthetic campaign brief and watch it get extracted, validated and sent to n8n, with an opt-in public demo log and owner-only review.";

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

type Mode = "guided" | "paste";
// "sample" is the offline walkthrough: it never reaches the send step below.
type Channel = "live" | "sample";
type Phase = "idle" | "running" | "submitted" | "blocked" | "failed";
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
  { label: "Submit brief", running: "Sending to n8n workflow", done: "Submission accepted" },
] as const;

function Intake() {
  const { recordBlocked } = useDemo();
  const [channel, setChannel] = useState<Channel>("live");
  useEffect(() => {
    if (window.location.hash === "#sample") setChannel("sample");
  }, []);
  const [mode, setMode] = useState<Mode>("guided");
  const [form, setForm] = useState<BriefForm>(VALID_FORM);
  const [text, setText] = useState(VALID_SAMPLE);
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0);
  const [run, setRun] = useState<Run | null>(null);
  const [failure, setFailure] = useState<DeliveryFailure | null>(null);
  const [accepted, setAccepted] = useState<DeliveryAccepted | null>(null);
  const [consent, setConsent] = useState(false);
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
          // Runs only start with consent checked, so the flag is always true here.
          result: send({ data: { text: run.text, publicLogConsent: true } }).catch(
            (): DeliveryResult => ({ ok: false, reason: "unreachable" }),
          ),
        };
      }
      void request.current.result.then((result) => {
        if (cancelled) return;
        if (result.ok) {
          setAccepted(result);
          setPhase("submitted");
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
  }, [phase, step, run, recordBlocked, send]);

  const start = () => {
    // Rule: no run, and so no request, without the public demo log consent.
    if (!consent) {
      document.getElementById("public-log-consent")?.focus();
      return;
    }
    // "Other" without a custom market never runs: send the visitor back to that field.
    if (mode === "guided" && marketMissing(form)) {
      document.getElementById("brief-market-other")?.focus();
      return;
    }
    // The guided form is sent as the same labeled brief text that paste mode uses.
    const source = mode === "guided" ? serializeBrief(form) : text;
    const brief = parseBrief(source);
    setRun({ text: source, brief, checks: validateBrief(brief, { demoDate: DEMO_DATE }) });
    setFailure(null);
    setAccepted(null);
    setStep(0);
    setPhase("running");
  };

  // Valid sample fills both modes; the invalid one only exists as pasted text,
  // so the form's dropdowns never offer an unsupported format.
  const load = (sample: "valid" | "invalid") => {
    if (sample === "valid") {
      setForm(VALID_FORM);
      setText(VALID_SAMPLE);
    } else {
      setMode("paste");
      setText(INVALID_SAMPLE);
    }
    setPhase("idle");
    setRun(null);
  };
  const current = mode === "guided" ? serializeBrief(form) : text;

  const failed = run ? run.checks.filter((check) => check.status === "fail") : [];
  const stepState = (index: number): StepState => {
    if (phase === "submitted") return "done";
    if (phase === "blocked") return index < 2 ? "done" : index === 2 ? "failed" : "skipped";
    if (phase === "failed") return index < 3 ? "done" : "failed";
    return index < step ? "done" : index === step ? "current" : "upcoming";
  };
  const caption = (index: number): string => {
    const item = STEPS[index];
    if (!item) return "";
    const current = stepState(index);
    if (current === "current") return item.running;
    if (current === "failed" && phase === "failed") return "Not submitted";
    if (current === "failed")
      return `${failed.length} ${failed.length === 1 ? "issue" : "issues"} found`;
    if (current === "skipped") return "Not submitted";
    if (current === "done")
      return item.done;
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
            Inspect or fill in the sample, then run the workflow to see validation and the submission result.
          </p>
        </div>
        <SyntheticTag />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div
          role="group"
          aria-label="Demo path"
          className="inline-flex rounded-md border border-border bg-card p-0.5"
        >
          {[
            { id: "live" as const, name: "Live workflow", icon: Send },
            { id: "sample" as const, name: "Explore sample", icon: Compass },
          ].map((item) => (
            <Button
              key={item.id}
              type="button"
              variant="ghost"
              size="sm"
              disabled={running}
              aria-pressed={channel === item.id}
              onClick={() => setChannel(item.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                channel === item.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <item.icon className="size-4" aria-hidden />
              {item.name}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {channel === "live"
            ? "Sends a valid brief to n8n. Needs your consent."
            : "Offline walkthrough of the sample. Nothing is sent."}
        </p>
      </div>

      {channel === "sample" ? (
        <SampleWalkthrough onGoLive={() => setChannel("live")} />
      ) : (
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
        <Panel title="Synthetic brief">
          <form
            className="space-y-4 p-4"
            onSubmit={(event) => {
              event.preventDefault();
              start();
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Input mode"
                className="inline-flex rounded-md border border-border bg-muted p-0.5"
              >
                {[
                  { id: "guided" as const, name: "Guided form", icon: ListChecks },
                  { id: "paste" as const, name: "Paste a brief", icon: ClipboardPaste },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={running}
                    aria-pressed={mode === item.id}
                    onClick={() => setMode(item.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                      mode === item.id
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <item.icon className="size-3.5" aria-hidden />
                    {item.name}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Sample briefs">
                {[
                  { id: "valid" as const, name: "Valid sample", sample: VALID_SAMPLE },
                  { id: "invalid" as const, name: "Invalid sample", sample: INVALID_SAMPLE },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={running}
                    aria-pressed={current === item.sample}
                    onClick={() => load(item.id)}
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-xs font-medium outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                      current === item.sample
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card hover:bg-accent",
                    )}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            {mode === "guided" ? (
              <BriefFormFields form={form} onChange={setForm} disabled={running} />
            ) : (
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
            )}

            <div className="flex items-start gap-2.5 rounded-md border border-border bg-muted/50 px-3 py-2.5">
              <Checkbox
                id="public-log-consent"
                checked={consent}
                onCheckedChange={(value) => setConsent(value === true)}
                disabled={running}
                aria-required
                className="mt-0.5"
              />
              <Label htmlFor="public-log-consent" className="text-xs font-normal leading-relaxed">
                <span>
                  I confirm this brief uses only fictional data, and I understand the accepted
                  booking details will be visible in the public demo log.{" "}
                  <span className="text-muted-foreground">(required)</span>
                </span>
              </Label>
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={running || !consent || (mode === "paste" && text.trim() === "")}
              className="w-full"
            >
              {running ? (
                <Loader2 className="motion-safe:animate-spin" aria-hidden />
              ) : (
                <Play aria-hidden />
              )}
              {running ? (step === 3 ? "Sending to n8n workflow" : "Running demo workflow") : "Run demo workflow"}
            </Button>
            <p className="text-xs text-muted-foreground">
              {mode === "guided"
                ? "The form is sent as the same labeled brief text used in Paste a brief."
                : `Formats: ${FORMAT_FAMILIES.join(", ")} variants from the guided form's list.`}{" "}
              Valid briefs go to n8n for the public demo log and the owner’s private review
              sheet. Approval stays manual there; decisions are not synced back.
            </p>
          </form>
        </Panel>

        <div className="space-y-4">
          {phase === "idle" ? (
            <section className="rounded-lg border border-dashed border-border bg-card px-5 py-8 text-center">
              <span className="mx-auto flex size-9 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
                <Sparkles className="size-4" aria-hidden />
              </span>
              <h2 className="mt-3 text-base font-semibold">Try the demo</h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Run the valid sample to submit for review, or the invalid sample to see validation errors.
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

              {phase === "submitted" && run && accepted && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-lg border border-brand/40 bg-brand-soft px-4 py-3 motion-safe:animate-in motion-safe:fade-in"
                >
                  <CheckCircle2 className="size-5 shrink-0 text-brand-strong" aria-hidden />
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold">
                      {accepted.publicLog ? "Added to the public demo log" : "Submission accepted"}
                    </p>
                    <p className="text-sm">{run.brief.campaign} · {formatMoney(run.brief.currency, run.brief.budget)}</p>
                    {accepted.submissionId && (
                      <p className="text-sm">
                        Submission ID{" "}
                        <span className="font-mono font-medium">{accepted.submissionId}</span>
                      </p>
                    )}
                    <p className="text-xs text-brand-strong">All validation checks passed · Sent to n8n</p>
                    {accepted.publicLog ? (
                      <>
                        <p className="text-sm text-muted-foreground">
                          It is the newest row at the bottom of the log. Review stays with the owner in a private sheet.
                        </p>
                        <a
                          href={PUBLIC_LOG_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xs pt-1.5 text-sm font-medium text-brand-strong underline underline-offset-4 hover:opacity-80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          Open public campaign log
                          <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                        </a>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        The workflow accepted the brief but did not confirm a public demo log entry. Review stays with the owner in a private sheet.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {phase === "blocked" && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-danger-soft px-4 py-3 motion-safe:animate-in motion-safe:fade-in"
                >
                  <p className="flex items-center gap-2 text-sm font-semibold text-destructive">
                    <Ban className="size-4 shrink-0" aria-hidden />
                    Blocked at validation. Not submitted.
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
                      Not submitted.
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
      )}
    </div>
  );
}

