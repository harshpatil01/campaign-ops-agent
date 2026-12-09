import { createFileRoute } from "@tanstack/react-router";

import { QueueTable } from "@/components/ops/queue-table";
import { Panel, SyntheticTag } from "@/components/ops/status";
import { useDemo } from "@/features/campaign-ops/store";

const description =
  "Sample bookings for simulated review only, separate from intake submissions and Google Sheets.";

export const Route = createFileRoute("/queue")({
  head: () => ({
    meta: [
      { title: "Demo review queue · Campaign Ops Agent" },
      { name: "description", content: description },
      { property: "og:title", content: "Demo review queue · Campaign Ops Agent" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: QueuePage,
});

function QueuePage() {
  const { state } = useDemo();
  const pending = state.bookings.filter((booking) => booking.status === "pending").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-2 pt-2 sm:pt-4">
        <div className="space-y-2">
          <h1 className="font-display text-4xl leading-none tracking-tight sm:text-5xl">Demo review queue</h1>
          <p className="text-sm text-muted-foreground">
            Sample simulation only. This queue is not connected to intake submissions or Google Sheets.
          </p>
        </div>
        <SyntheticTag />
      </div>
      <p className="text-sm text-muted-foreground">
        Visitors cannot approve live submissions here. The owner reviews them manually in Google Sheets.
      </p>
      <Panel
        title={`${state.bookings.length} sample bookings`}
        action={<span className="text-xs text-muted-foreground">{pending} pending demo review</span>}
      >
        <QueueTable bookings={state.bookings} />
      </Panel>
    </div>
  );
}
