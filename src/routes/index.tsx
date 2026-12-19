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
            <ShieldCheck size={16} />
            Private workspace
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
        <CampaignArt />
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
// Original vector artwork for a fictional outdoor campaign.
function CampaignArt() {
  return (
    <svg className="ops-art" viewBox="0 0 510 290" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#7472ef" />
          <stop offset=".54" stopColor="#ffa598" />
          <stop offset="1" stopColor="#ffd7a3" />
        </linearGradient>
        <linearGradient id="slope" x2=".3" y2="1">
          <stop stopColor="#7160ca" />
          <stop offset="1" stopColor="#272364" />
        </linearGradient>
        <clipPath id="frame">
          <rect width="302" height="178" rx="8" />
        </clipPath>
        <pattern id="dots" width="15" height="15" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#756dd9" opacity=".3" />
        </pattern>
        <g id="tree">
          <path d="M0 0l-4 12 2-1-5 10 4-2-6 12 8-2v5h2v-5l8 2-6-12 4 2-5-10 2 1Z" />
        </g>
      </defs>
      <rect x="26" width="465" height="290" fill="url(#dots)" />
      <g transform="translate(101 53) rotate(7 151 89)">
        <rect x="13" y="-3" width="325" height="200" rx="14" fill="#a49afa" />
        <rect x="4" y="6" width="322" height="194" rx="13" fill="#6457dc" />
      </g>
      <g transform="translate(92 54) rotate(-6 151 89)">
        <rect x="-9" y="-9" width="320" height="196" rx="15" fill="white" />
        <g clipPath="url(#frame)">
          <rect width="302" height="178" fill="url(#sky)" />
          <circle cx="210" cy="67" r="32" fill="#fff1bc" />
          <path
            d="M0 88L41 58 64 79 90 60 127 92 162 62 197 99 235 74 246 81 286 38 310 56V180H0"
            fill="#b279b5"
          />
          <path
            d="M0 84L41 73 69 93 86 82 110 96 166 48 183 68 191 64 224 99 273 71 306 88V180H0"
            fill="url(#slope)"
          />
          <path d="M166 48l-10 23 10-6 7 11 2-12 12 10-5-6 9-4-8 4Z" fill="#ffd7cf" />
          <path d="M0 78Q45 80 98 114L138 119 188 130 260 107 306 108V180H0" fill="#433b94" />
          <path d="M0 125Q102 114 186 129T308 124V180H0" fill="#a7a3ff" />
          <path d="M0 153L145 136 89 134 194 130 142 134 172 136 67 156Z" fill="#ffdacc" />
          <g fill="#24225e">
            <path d="M0 95L49 123 126 134 78 145 0 153ZM302 87L221 125 183 139 258 151 302 150Z" />
            {Array.from({ length: 34 }, (_, i) => {
              const a = i % 17,
                scale = 0.35 + ((i * 17) % 11) / 14;
              return (
                <use
                  key={i}
                  href="#tree"
                  transform={`translate(${i < 17 ? a * 5 : 302 - a * 5} ${100 + a * 1.9 - scale * 26}) scale(${scale})`}
                />
              );
            })}
          </g>
          <path d="M0 152Q72 169 143 162T302 136V180H0" fill="#141541" />
          <g fill="#141541">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <use
                key={i}
                href="#tree"
                transform={`translate(${300 - i * 9} ${78 + i * 10}) scale(${2.5 - i * 0.29})`}
              />
            ))}
          </g>
          <path d="M20 30l8-13 9 13h-5l-4-6-3 6Zm12-10 4-6 10 16h-5Z" fill="white" />
          <text x="51" y="29" fontSize="12" fontWeight="700" fill="white" letterSpacing="1.5">
            FJORD &amp; FIELD
          </text>
          <text x="94" y="163" fontSize="10" fontWeight="600" letterSpacing="2" fill="white">
            WINTER LAYERS
          </text>
        </g>
      </g>
      <g transform="translate(42 163)">
        <rect width="94" height="73" rx="12" fill="white" />
        <g fill="#6554e8">
          {[17, 31, 24, 44, 37].map((h, i) => (
            <rect
              key={i}
              x={14 + 14 * i}
              y={57 - h}
              width="9"
              height={h}
              rx="3"
              opacity={0.45 + i * 0.13}
            />
          ))}
        </g>
      </g>
      <g transform="translate(406 53)">
        <circle r="30" fill="white" />
        <circle r="22" fill="#167e69" />
        <path
          d="M-10 0l7 7 13-14"
          stroke="white"
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path
        d="M358 177l18 57 10-19 20 24 11-10-21-23 21-6Z"
        fill="#5042ce"
        stroke="white"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
