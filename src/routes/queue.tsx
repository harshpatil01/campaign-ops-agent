import { createFileRoute } from "@tanstack/react-router";

import { QueueTable } from "@/components/ops/queue-table";
import { Panel, SyntheticTag } from "@/components/ops/status";
import { useDemo } from "@/features/campaign-ops/store";

const description =
  "Validated campaign bookings waiting for human approval. Synthetic data, simulated in the browser.";

export const Route = createFileRoute("/queue")({
  head: () => ({
    meta: [
      { title: "Booking queue · Campaign Ops Agent" },
      { name: "description", content: description },
      { property: "og:title", content: "Booking queue · Campaign Ops Agent" },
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
          <h1 className="font-display text-4xl leading-none tracking-tight sm:text-5xl">Booking queue</h1>
          <p className="text-sm text-muted-foreground">
            Only briefs that pass every check appear here. Open a row to approve or reject.
          </p>
        </div>
        <SyntheticTag />
      </div>
      <Panel
        title={`${state.bookings.length} bookings`}
        action={<span className="text-xs text-muted-foreground">{pending} pending review</span>}
      >
        <QueueTable bookings={state.bookings} />
      </Panel>
    </div>
  );
}
