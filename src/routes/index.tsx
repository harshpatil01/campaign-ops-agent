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
    <div className="rounded-lg border border-border bg-card px-4 py-3">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{label}</span>
        <Icon className="size-4" aria-hidden />
      </div>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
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
          ? { label: "Human approval", caption: "Waiting for reviewer", state: "waiting" }
          : focus.status === "approved"
            ? {
                label: "Human approval",
                caption: `Approved ${focus.decidedAt ?? ""}`,
                state: "done",
              }
            : {
                label: "Human approval",
                caption: `Rejected ${focus.decidedAt ?? ""}`,
                state: "failed",
              },
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
          <p className="text-sm text-muted-foreground">
            Campaign briefs are extracted, validated by fixed rules, then approved by a person.
          </p>
        </div>
        <SyntheticTag />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Pending review"
          value={count("pending")}
          hint="Awaiting human approval"
          icon={Clock}
        />
        <Kpi
          label="Approved"
          value={count("approved")}
          hint="Signed off this session"
          icon={CheckCircle2}
        />
        <Kpi label="Rejected" value={count("rejected")} hint="Returned to planner" icon={XCircle} />
        <Kpi
          label="Blocked at validation"
          value={state.blockedCount}
          hint="Never entered the queue"
          icon={Ban}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title={focus ? `Workflow · ${focus.id} ${focus.brief.client ?? ""}` : "Workflow"}
          className="flex flex-col lg:col-span-2"
        >
          <div className="flex-1 px-4 py-4">
            <WorkflowSteps steps={steps} label="Workflow progress" />
          </div>
          {focus ? (
            <p className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{focus.brief.campaign}</span> ·{" "}
              {formatDate(focus.brief.startDate)} – {formatDate(focus.brief.endDate)} ·{" "}
              {formatMoney(focus.brief.currency, focus.brief.budget)} ·{" "}
              {focus.brief.placements.length} placements
            </p>
          ) : null}
        </Panel>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <div className="rounded-lg border border-brand/40 bg-brand-soft p-3">
            <p className="text-sm font-semibold text-accent-foreground">Try the demo</p>
            <p className="mt-0.5 text-xs text-accent-foreground/80">
              Run a sample brief through all four steps in about five seconds.
            </p>
            <Button asChild size="sm" className="mt-2.5">
              <Link to="/intake">
                <Play aria-hidden /> Start with a brief
              </Link>
            </Button>
          </div>
          <IntegrationCard />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel
          title="Booking queue"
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
