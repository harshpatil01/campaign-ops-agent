import { createFileRoute } from "@tanstack/react-router";

import { ActivityList } from "@/components/ops/activity-list";
import { Panel, SyntheticTag } from "@/components/ops/status";
import { useDemo } from "@/features/campaign-ops/store";

const description =
  "Activity feed of simulated workflow events and review decisions. Synthetic data only.";

export const Route = createFileRoute("/activity")({
  head: () => ({
    meta: [
      { title: "Activity · Campaign Ops Agent" },
      { name: "description", content: description },
      { property: "og:title", content: "Activity · Campaign Ops Agent" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ActivityPage,
});

function ActivityPage() {
  const { state } = useDemo();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-2 pt-2 sm:pt-4">
        <div className="space-y-2">
          <h1 className="font-display text-4xl leading-none tracking-tight sm:text-5xl">Activity</h1>
          <p className="text-sm text-muted-foreground">
            Workflow events and review decisions from this demo session, newest first.
          </p>
        </div>
        <SyntheticTag />
      </div>
      <Panel
        title={`${state.activity.length} events`}
        action={<span className="text-xs text-muted-foreground">Times use the demo clock</span>}
      >
        <ActivityList entries={state.activity} />
      </Panel>
    </div>
  );
}
