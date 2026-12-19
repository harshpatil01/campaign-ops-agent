import { createFileRoute } from "@tanstack/react-router";
import { SampleWalkthrough } from "@/components/ops/sample-walkthrough";
import { useDemo } from "@/features/campaign-ops/store";

const description =
  "Explore a fictional campaign from brief to review. All checks run in your browser.";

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
  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-widest text-brand-strong">
          Interactive simulation
        </p>
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Brief intake</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Play the sample as written, then change a placement budget and replay to see what blocks a
          booking. All checks run in this tab.
        </p>
      </header>
      <SampleWalkthrough key={state.epoch} />
    </div>
  );
}
