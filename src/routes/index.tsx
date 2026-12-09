import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Ban, CheckCircle2, Clock, Play, XCircle, type LucideIcon } from "lucide-react";

import { ActivityList } from "@/components/ops/activity-list";
import { IntegrationCard } from "@/components/ops/integration-card";
import { QueueTable } from "@/components/ops/queue-table";
import { Panel, SyntheticTag } from "@/components/ops/status";
import { WorkflowSteps, type WorkflowStep } from "@/components/ops/workflow-steps";
import { Button } from "@/components/ui/button";
import { briefFields, formatDate, formatMoney } from "@/features/campaign-ops/brief";
import { useDemo } from "@/features/campaign-ops/store";

const description =
  "Ad operations console prototype: brief intake, field extraction, validation and human approval, simulated in the browser with synthetic data.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview · Campaign Ops Agent" },
      { name: "description", content: description },
      { property: "og:title", content: "Campaign Ops Agent" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});

function Kpi({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
}) {
  return (
    <div className="bg-card px-4 py-4 sm:px-5">
      <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        <span>{label}</span>
        <Icon className="size-3.5" aria-hidden />
      </div>
      <p className="mt-3 font-display text-5xl leading-none tabular-nums sm:text-6xl">{value}</p>
      <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function Overview() {
  const { state } = useDemo();
  const count = (status: string) =>
    state.bookings.filter((booking) => booking.status === status).length;
  const focus = state.bookings.find((booking) => booking.status === "pending") ?? state.bookings[0];

  const steps: WorkflowStep[] = focus
    ? [
        { label: "Brief intake", caption: `Received ${focus.receivedAt}`, state: "done" },
        {
          label: "Field extraction",
          caption: `${briefFields(focus.brief).filter((field) => field.value !== null).length} fields extracted`,
          state: "done",
        },
        {
          label: "Validation",
          caption: `${focus.checks.filter((check) => check.status === "pass").length} of ${focus.checks.length} checks passed`,
          state: "done",
        },
        focus.status === "pending"
          ? { label: "Demo review", caption: "Waiting for simulated review", state: "waiting" }
          : focus.status === "approved"
            ? {
                label: "Demo review",
                caption: `Demo approved ${focus.decidedAt ?? ""}`,
                state: "done",
              }
            : {
                label: "Demo review",
                caption: `Demo rejected ${focus.decidedAt ?? ""}`,
                state: "failed",
              },
      ]
    : [];

  return (
    <div className="space-y-5">
      <div className="grid gap-x-8 gap-y-3 pb-2 pt-2 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:items-end">
        <div>
          <p className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            <span className="h-px w-8 bg-warning" aria-hidden />
            Brief to booking · four stages
          </p>
          <h1 className="mt-3 font-display text-6xl leading-[0.9] tracking-tight sm:text-7xl lg:text-8xl">
            Overview
          </h1>
        </div>
        <div className="space-y-3 lg:pb-2">
          <p className="text-sm text-muted-foreground">
            Start with Guided intake to validate and submit a synthetic brief. Review in this console is a separate simulation.
          </p>
          <SyntheticTag />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="stage-grid flex flex-col overflow-hidden rounded-lg border border-border bg-card lg:col-span-2">
          <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border px-4 py-2.5 sm:px-5">
            <h2 className="truncate font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {focus ? `Workflow · ${focus.id} ${focus.brief.client ?? ""}` : "Workflow"}
            </h2>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-brand-strong">
              <span
                className="size-1.5 rounded-full bg-brand motion-safe:animate-pulse"
                aria-hidden
              />
              Demo simulation
            </span>
          </header>
          {focus ? (
            <p className="px-4 pt-6 font-display text-3xl leading-tight sm:px-5 sm:text-4xl">
              {focus.brief.campaign}
            </p>
          ) : null}
          <div className="flex-1 px-4 pb-6 pt-8 sm:px-5">
            <WorkflowSteps steps={steps} label="Workflow progress" />
          </div>
          {focus ? (
            <p className="border-t border-border px-4 py-2.5 font-mono text-[11px] text-muted-foreground sm:px-5">
              {formatDate(focus.brief.startDate)} – {formatDate(focus.brief.endDate)} ·{" "}
              {formatMoney(focus.brief.currency, focus.brief.budget)} ·{" "}
              {focus.brief.placements.length} placements
            </p>
          ) : null}
        </section>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-[1fr_auto]">
          <div className="paper flex flex-col justify-between gap-6 rounded-lg bg-warning p-4 sm:p-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em]">Try the demo</p>
              <p className="mt-2 font-display text-3xl leading-[1.05]">
                Inspect a brief. Validate. Submit.
              </p>
            </div>
            <Button asChild size="sm" className="self-start">
              <Link to="/intake">
                <Play aria-hidden /> Start with a brief
              </Link>
            </Button>
          </div>
          <IntegrationCard />
        </div>
      </div>

      <div className="paper grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
        <Kpi
          label="Demo pending"
          value={count("pending")}
          hint="Sample review only"
          icon={Clock}
        />
        <Kpi
          label="Demo approved"
          value={count("approved")}
          hint="Simulated this session"
          icon={CheckCircle2}
        />
        <Kpi label="Demo rejected" value={count("rejected")} hint="Simulated this session" icon={XCircle} />
        <Kpi
          label="Blocked at validation"
          value={state.blockedCount}
          hint="Not submitted"
          icon={Ban}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title="Demo review queue"
          className="xl:col-span-2"
          action={
            <Link
              to="/queue"
              className="inline-flex items-center gap-1 rounded text-xs font-medium text-brand-strong hover:underline"
            >
              View all <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          }
        >
          <QueueTable compact bookings={state.bookings.slice(0, 5)} />
        </Panel>
        <Panel
          title="Recent activity"
          action={
            <Link
              to="/activity"
              className="inline-flex items-center gap-1 rounded text-xs font-medium text-brand-strong hover:underline"
            >
              View all <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          }
        >
          <ActivityList entries={state.activity.slice(0, 5)} />
        </Panel>
      </div>
    </div>
  );
}
