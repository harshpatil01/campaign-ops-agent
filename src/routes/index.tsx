import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, X, CalendarPlus, FileSearch, Inbox, Play, Plus, RotateCcw } from "lucide-react";
import { PrivateReview } from "@/components/ops/private-review";
import { ActivityList } from "@/components/ops/activity-list";
import { BookingDrawer } from "@/components/ops/booking-drawer";
import { DEMO_DATE, formatDate, formatMoney, parseBrief, validateBrief } from "@/features/campaign-ops/brief";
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
      { title: "Campaign Ops Agent · Campaign Intake & Booking Automation" },
      { name: "description", content: description },
      { name: "twitter:title", content: "Campaign Ops Agent" },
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

const sample = `Client: Alder & Finch
Campaign: City Breaks
Objective: Awareness
Market: Germany
Flight: 2026-12-09 to 2026-12-31
Budget: EUR 18,000
Placements:
- Travel guide | Format: Native | Size: in-feed | Budget: EUR 6,000 | Booked impressions: 300,000
- Destination films | Format: Video | Size: 30s | Budget: EUR 12,000 | Booked impressions: 400,000`;

function Overview() {
  const { state } = useDemo();
  return <Desk key={state.epoch} />;
}

function Desk() {
  const { state, queueBrief, recordBlocked } = useDemo();
  const [selected, select] = useState<string>();
  const [opened, open] = useState<string | null>(null);
  const [replay, repeat] = useState(0);
  const pending = state.bookings.filter((b) => b.status === "pending");
  const closed = state.bookings.filter((b) => b.status !== "pending");
  const booking = state.bookings.find((b) => b.id === selected) ?? pending[0] ?? state.bookings[0]!;
  const { id, brief, status, checks } = booking;
  const money = (amount: number | null) =>
    formatMoney(brief.currency, amount).replace(/^EUR /, "€");
  const total = brief.budget ?? 0;
  const allocated = brief.placements.reduce((sum, p) => sum + (p.budget ?? 0), 0);
  const impressions = brief.placements.every((p) => p.impressions !== null)
    ? brief.placements.reduce((sum, p) => sum + (p.impressions ?? 0), 0)
    : null;
  const passed = checks.filter((c) => c.status === "pass").length;
  const extra = state.bookings.find((b) => b.brief.client === "Alder & Finch" && b.brief.campaign === "City Breaks");

  function receive() {
    const next = parseBrief(sample);
    const results = validateBrief(next, { demoDate: DEMO_DATE });
    if (results.some((c) => c.status === "fail")) return recordBlocked(next, results);
    select(queueBrief(next, results));
  }

  return (
    <div className="desk">
      <header className="desk-tools">
        <div>
          <p className="desk-label">Ad operations  /  Synthetic data</p>
          <h1>Booking desk</h1>
        </div>
        <div className="ops-actions">
          <Link className="ops-btn secondary" to="/" search={{ workspace: "check" }}>
            <FileSearch size={16} /> Check a brief
          </Link>
          <Link className="ops-btn" to="/" search={{ workspace: "prepare" }}>
            <CalendarPlus size={16} /> Prepare a booking
          </Link>
        </div>
      </header>
      <div className="desk-split">
        <aside aria-label="Demo bookings">
          <h2><Inbox size={17} /> Campaign inbox</h2>
          {!extra && (
            <button className="desk-add" onClick={receive}>
              <Plus size={16} /> Receive sample brief
            </button>
          )}
          {[pending, closed].map((group, i) => (
            <section key={i}>
              <h3 className="desk-label">{i ? "Reviewed" : "Needs review"} · {group.length}</h3>
              {!group.length && <p className="desk-empty">{i ? "Decisions appear here." : "All caught up."}</p>}
              {group.map((item) => (
                <button className="desk-ticket" key={item.id} aria-pressed={id === item.id}
                  onClick={() => select(item.id)}>
                  <small>{item.id} · {item.status === "pending" ? item.receivedAt : item.status}</small>
                  <strong>{item.brief.campaign}</strong>
                  {item.brief.client}
                </button>
              ))}
            </section>
          ))}
          <Link className="desk-guide" to="/intake"><Play size={14} /> Explore automation</Link>
        </aside>
        <article aria-label="Selected booking">
          <div className="desk-line" aria-live="polite">
            <span className="desk-label">{id} · {brief.client}</span>
            <span className={"desk-status " + status}>
              {status === "pending" ? "Awaiting review" : status === "approved" ? "Approved" : "Rejected"}
            </span>
          </div>
          <h2>{brief.campaign}</h2>
          <p>{brief.market} · {formatDate(brief.startDate)} – {formatDate(brief.endDate)}</p>
          <div className="desk-route" key={id + status + replay}>
            {[
              ["Received", booking.receivedAt],
              ["Extracted", brief.placements.length + " placements"],
              ["Validated", passed + "/" + checks.length + " passed"],
              [status === "pending" ? "Human review" : status === "approved" ? "Approved" : "Rejected",
                booking.decidedAt ?? "Decision required"],
            ].map(([label, detail], i) => (
              <div key={label} className={i === 3 ? status : ""}>
                <span aria-hidden="true">
                  {i < 3 || status === "approved" ? <Check size={14} /> :
                    status === "pending" ? <Clock3 size={14} /> : <X size={14} />}
                </span>
                <strong>{label}</strong>{detail}
              </div>
            ))}
          </div>
          <div className="desk-line">
            <button className="desk-replay" onClick={() => repeat(replay + 1)}>
              <RotateCcw size={14} /> Replay steps
            </button>
            <button className="ops-btn" onClick={() => open(id)}>
              {status === "pending" ? "Review booking" : "View decision"} <ArrowRight size={16} />
            </button>
          </div>
          <div className="desk-line desk-budget">
            <div>
              <h3>Placement plan</h3>
              <small>{impressions === null ? "Impressions incomplete" : impressions.toLocaleString("en-US") + " booked impressions"}</small>
            </div>
            <strong>{money(total)}</strong>
          </div>
          <div className="desk-allocation" key={id} aria-hidden="true">
            {brief.placements.map((p, index) => (
              <i key={index} style={{ flexGrow: Math.max(0, p.budget ?? 0) }} />
            ))}
          </div>
          <table className="desk-plan" aria-label="Placement allocation">
            <thead>
              <tr><th>Placement</th><th>Impressions</th><th>Budget</th><th>Share</th></tr>
            </thead>
            <tbody>
              {brief.placements.map((p, index) => (
                <tr key={index}>
                  <th scope="row"><i aria-hidden="true" />{p.name}<small>{p.format}</small></th>
                  <td>{p.impressions?.toLocaleString("en-US") ?? "—"}</td>
                  <td>{money(p.budget)}</td>
                  <td>{total ? ((p.budget ?? 0) * 100 / total).toFixed(1) + "%" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="desk-balance">{Math.abs(total - allocated) < 0.005 ? "Budget fully allocated" : "Budget difference: " + money(total - allocated)}</p>
        </article>
      </div>
      <div className="ops-heading">
        <h2>Recent activity</h2>
        <Link to="/activity">View all <ArrowRight size={15} /></Link>
      </div>
      <div className="ops-card ops-history">
        <ActivityList entries={state.activity.slice(0, 3)} />
      </div>
      <BookingDrawer bookingId={opened} onClose={() => open(null)} />
    </div>
  );
}
