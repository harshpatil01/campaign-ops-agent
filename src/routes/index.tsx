import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  FileSearch,
  CalendarPlus,
  Play,
  Check,
  Clock3,
  X,
  ShieldCheck,
  CalendarDays,
  Globe2,
  ChevronRight,
} from "lucide-react";
import { PrivateReview } from "@/components/ops/private-review";
import { ActivityList } from "@/components/ops/activity-list";
import { BookingDrawer } from "@/components/ops/booking-drawer";
import { StatusBadge } from "@/components/ops/status";
import { formatDate, formatMoney } from "@/features/campaign-ops/brief";
import { useDemo } from "@/features/campaign-ops/store";

const description =
  "Check an advertising brief, prepare a placement plan or practise reviewing a fictional campaign in your browser.";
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

function Home() {
  const { workspace } = Route.useSearch();
  if (workspace) return <PrivateReview key={workspace} guided={workspace === "prepare"} />;
  return <Overview />;
}

function Overview() {
  const { state } = useDemo();
  const [openedEpoch, setOpen] = useState<number | null>(null);
  const booking = state.bookings[0]!;
  const { brief, status, checks } = booking;
  const total = brief.budget ?? 0;
  const money = (amount: number | null) =>
    formatMoney(brief.currency, amount).replace(/^EUR /, "€");
  const impressions = brief.placements.reduce((sum, p) => sum + (p.impressions ?? 0), 0);
  const stages = [
    ["Brief received", booking.receivedAt],
    ["Fields extracted", brief.placements.length + " placements identified"],
    [
      "Validation complete",
      checks.filter((c) => c.status === "pass").length + " of " + checks.length + " checks passed",
    ],
    [
      status === "pending"
        ? "Awaiting approval"
        : status === "approved"
          ? "Booking approved"
          : "Booking rejected",
      booking.decidedAt ?? "Ready for your review",
    ],
  ];
  return (
    <>
      <section className="ops-hero">
        <div>
          <p className="ops-eyebrow">
            <ShieldCheck size={14} />
            Shared inbox · briefs to review
          </p>
          <h1>From brief to booking</h1>
          <p className="ops-lede">
            Catch missing details, draft a follow-up email and turn an advertising brief into a
            booking plan.
          </p>
          <div className="ops-actions">
            <Link className="ops-btn" to="/" search={{ workspace: "check" }}>
              <FileSearch size={18} />
              Check a brief
            </Link>
            <Link className="ops-btn secondary" to="/" search={{ workspace: "prepare" }}>
              <CalendarPlus size={18} />
              Prepare a booking
            </Link>
          </div>
        </div>
      </section>
      <div className="ops-heading">
        <h2>Campaign demo</h2>
        <span>Synthetic data</span>
        <Link to="/intake">
          <Play size={14} fill="currentColor" />
          Explore automation
        </Link>
      </div>
      <div className="ops-layout">
        <section className="ops-card">
          <div className="ops-row">
            <div className="ops-client">
              <span>F&amp;F</span>
              <div>
                <h3>{brief.campaign}</h3>
                <p>
                  {brief.client} · {booking.id}
                </p>
              </div>
            </div>
            <StatusBadge status={status} />
          </div>
          <div className="ops-details">
            <span>
              <CalendarDays />
              {formatDate(brief.startDate)} – {formatDate(brief.endDate)}
            </span>
            <span>
              <Globe2 />
              {brief.market}
            </span>
          </div>
          <dl className="ops-metrics">
            {[
              ["Total budget", money(total)],
              ["Booked impressions", impressions.toLocaleString("en-US")],
              ["Placements", brief.placements.length],
            ].map(([label, val]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{val}</dd>
              </div>
            ))}
          </dl>
          <div className="ops-row">
            <h4>Budget allocation</h4>
            <span className="ops-match">
              <Check size={14} />
              Fully allocated
            </span>
          </div>
          <div className="ops-bar-chart" aria-hidden="true">
            {brief.placements.map((p) => (
              <i key={p.name} style={{ flex: p.budget ?? 0 }} />
            ))}
          </div>
          <ul className="ops-breakdown">
            {brief.placements.map((p) => (
              <li key={p.name}>
                <i />
                {p.name}
                <strong>{money(p.budget)}</strong>
                <span>{total ? Math.round(((p.budget ?? 0) / total) * 100) : 0}%</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="ops-card ops-progress">
          <h3>Booking progress</h3>
          <ol>
            {stages.map(([label, caption], i) => {
              const Icon =
                i < 3 || status === "approved" ? Check : status === "pending" ? Clock3 : X;
              return (
                <li key={label} className={i === 3 ? status : ""}>
                  <span>
                    <Icon size={16} strokeWidth={2.6} />
                  </span>
                  <div>
                    <h4>{label}</h4>
                    <p>{caption}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <button className="ops-btn" onClick={() => setOpen(state.epoch)}>
            {status === "pending" ? "Review booking" : "View decision"}
            <ArrowRight size={17} />
          </button>
        </section>
      </div>
      <div className="ops-heading">
        <h2>Recent activity</h2>
        <Link to="/activity">
          View all
          <ChevronRight size={16} />
        </Link>
      </div>
      <div className="ops-card ops-history">
        <ActivityList entries={state.activity.slice(0, 3)} />
      </div>
      <BookingDrawer
        bookingId={openedEpoch === state.epoch ? booking.id : null}
        onClose={() => setOpen(null)}
      />
    </>
  );
}
