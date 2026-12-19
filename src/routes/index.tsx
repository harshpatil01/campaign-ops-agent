import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Ban, CheckCircle2, Clock, Play, XCircle, type LucideIcon } from "lucide-react";

import { PrivateReview } from "@/components/ops/private-review";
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
  validateSearch: (search: Record<string, unknown>): { workspace?: "check" | "prepare" } =>
    search["workspace"] === "check" || search["workspace"] === "prepare"
      ? { workspace: search["workspace"] }
      : {},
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
  component: Home,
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

function Home() {
  const { workspace } = Route.useSearch();
  if (workspace) return <PrivateReview key={workspace} guided={workspace === "prepare"} />;
  return <Overview />;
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
      <header className="space-y-3 pb-2 pt-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.17em] text-brand-strong">
          Campaign Ops Agent
        </p>
        <h1 className="font-display text-5xl leading-none tracking-tight sm:text-6xl">
          From brief to booking
        </h1>
        <p className="text-sm text-muted-foreground">
          Check a brief privately or explore the booking workflow with fictional data.
        </p>
      </header>
      <nav aria-label="Start a task" className="grid gap-3 md:grid-cols-3">
        <Link
          to="/"
          search={{ workspace: "check" }}
          className="rounded-xl bg-primary p-5 text-primary-foreground transition hover:opacity-90"
        >
          <span className="flex items-center justify-between font-mono text-xs">
            01 / PRIVATE <ArrowRight size={18} />
          </span>
          <span className="mt-4 block font-display text-3xl leading-tight">Check a brief</span>
          <span className="mt-2 block text-sm">Spot gaps and draft a clarification email.</span>
        </Link>
        <Link
          to="/"
          search={{ workspace: "prepare" }}
          className="rounded-xl border bg-card p-5 transition hover:border-brand"
        >
          <span className="flex items-center justify-between font-mono text-xs text-brand-strong">
            02 / PRIVATE <ArrowRight size={18} />
          </span>
          <span className="mt-4 block font-display text-3xl leading-tight">Prepare a booking</span>
          <span className="mt-2 block text-sm text-muted-foreground">
            Build a placement plan and export a draft CSV.
          </span>
        </Link>
        <a
          href="/intake#sample"
          className="rounded-xl border bg-card p-5 transition hover:border-warning"
        >
          <span className="flex items-center justify-between font-mono text-xs text-warning-strong">
            03 / OFFLINE DEMO <Play size={16} />
          </span>
          <span className="mt-4 block font-display text-3xl leading-tight">Explore automation</span>
          <span className="mt-2 block text-sm text-muted-foreground">
            Follow a sample brief through validation and review.
          </span>
        </a>
      </nav>
      <div className="flex items-center justify-between gap-2 pt-2">
        <h2 className="font-display text-3xl">Demo activity</h2>
        <SyntheticTag />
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
              <p className="font-mono text-[10px] uppercase tracking-[0.14em]">Live integration</p>
              <p className="mt-2 font-display text-3xl leading-[1.05]">
                Submit a fictional brief with consent.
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
        <Kpi label="Demo pending" value={count("pending")} hint="Sample review only" icon={Clock} />
        <Kpi
          label="Demo approved"
          value={count("approved")}
          hint="Simulated this session"
          icon={CheckCircle2}
        />
        <Kpi
          label="Demo rejected"
          value={count("rejected")}
          hint="Simulated this session"
          icon={XCircle}
        />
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
