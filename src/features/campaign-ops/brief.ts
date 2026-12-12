// Pure, deterministic brief parsing and validation for the client-side demo.

export const DEMO_DATE = "2026-12-07";
export const MIN_BUDGET = 1000;
// Every format stays inside a family the n8n workflow already accepts:
// Display, Native or Video. Adding a family means changing that workflow first.
export const FORMAT_FAMILIES: readonly string[] = ["Display", "Native", "Video"];
export const SUPPORTED_FORMATS: readonly string[] = [
  "Display 970x250",
  "Display 300x250",
  "Display 300x600",
  "Display 728x90",
  "Display 160x600",
  "Display 320x50",
  "Native tile",
  "Native in-feed",
  "Video 6s",
  "Video 15s",
  "Video 30s",
];

// Size / variant choices for one format family, e.g. Display -> 970x250.
export function sizesFor(family: string): string[] {
  return SUPPORTED_FORMATS.filter((format) => format.startsWith(`${family} `)).map((format) =>
    format.slice(family.length + 1),
  );
}

export interface Placement {
  name: string;
  // Family and size joined, e.g. "Display 970x250".
  format: string;
  budget: number | null;
  // Optional; null when the brief does not state it.
  impressions: number | null;
}

export interface ExtractedBrief {
  client: string | null;
  campaign: string | null;
  objective: string | null;
  market: string | null;
  startDate: string | null;
  endDate: string | null;
  currency: string | null;
  budget: number | null;
  placements: Placement[];
}

export interface ValidationCheck {
  id: string;
  label: string;
  status: "pass" | "fail";
  detail: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function isIsoDate(value: string | null): value is string {
  if (!value) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function formatDate(value: string | null): string {
  if (!value) return "—";
  if (!isIsoDate(value)) return value;
  const [year, month, day] = value.split("-");
  return `${day} ${MONTHS[Number(month) - 1] ?? ""} ${year}`;
}

export function formatMoney(currency: string | null, amount: number | null): string {
  if (amount === null) return "—";
  return `${currency ?? ""} ${amount.toLocaleString("en-US")}`.trim();
}

function parseMoney(text: string): { currency: string | null; amount: number | null } {
  const match = /([A-Za-z]{3})?\s*(\d[\d,]*(?:\.\d+)?)/.exec(text);
  if (!match) return { currency: null, amount: null };
  const amount = Number((match[2] ?? "").replace(/,/g, ""));
  return {
    currency: match[1] ? match[1].toUpperCase() : null,
    amount: Number.isFinite(amount) ? amount : null,
  };
}

// A placement line is "name | ..." followed by either the guided form's labeled
// parts (Format, Size, Budget, optional Booked impressions) or the older plain
// "Display 970x250 | EUR 24,000" parts that pasted briefs may still use.
function parsePlacement(line: string): Placement {
  const parts = line
    .replace(/^[-*•]\s*/, "")
    .split("|")
    .map((part) => part.trim());
  const labeled = new Map<string, string>();
  const plain: string[] = [];
  for (const part of parts.slice(1)) {
    const pair = /^([A-Za-z ]+):\s*(.*)$/.exec(part);
    if (pair) labeled.set((pair[1] ?? "").trim().toLowerCase(), (pair[2] ?? "").trim());
    else plain.push(part);
  }
  const family = labeled.get("format");
  const format =
    family === undefined
      ? (plain.shift() ?? "")
      : [family, labeled.get("size") ?? ""].filter(Boolean).join(" ");
  const impressions = /^\d[\d,]*$/.exec(labeled.get("booked impressions") ?? "");
  return {
    name: parts[0] ?? "",
    format,
    budget: parseMoney(labeled.get("budget") ?? plain.shift() ?? "").amount,
    impressions: impressions ? Number(impressions[0].replace(/,/g, "")) : null,
  };
}

export function parseBrief(text: string): ExtractedBrief {
  const fields = new Map<string, string>();
  const placements: Placement[] = [];
  let inPlacements = false;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (inPlacements && /^[-*•]/.test(line)) {
      placements.push(parsePlacement(line));
      continue;
    }
    const pair = /^([A-Za-z ]+):\s*(.*)$/.exec(line);
    if (!pair) continue;
    const key = (pair[1] ?? "").trim().toLowerCase();
    const value = (pair[2] ?? "").trim();
    inPlacements = key === "placements";
    if (value) fields.set(key, value);
  }

  const flight = /^(\S+)\s+to\s+(\S+)$/i.exec(fields.get("flight") ?? "");
  const money = parseMoney(fields.get("budget") ?? "");

  return {
    client: fields.get("client") ?? null,
    campaign: fields.get("campaign") ?? null,
    objective: fields.get("objective") ?? null,
    market: fields.get("market") ?? null,
    startDate: flight?.[1] ?? null,
    endDate: flight?.[2] ?? null,
    currency: money.currency,
    budget: money.amount,
    placements,
  };
}

export function validateBrief(
  brief: ExtractedBrief,
  options: { demoDate: string },
): ValidationCheck[] {
  const checks: ValidationCheck[] = [];
  const add = (id: string, label: string, ok: boolean, pass: string, fail: string) =>
    checks.push({ id, label, status: ok ? "pass" : "fail", detail: ok ? pass : fail });

  const missing = [
    ["Client", brief.client],
    ["Campaign", brief.campaign],
    ["Objective", brief.objective],
    ["Flight dates", brief.startDate && brief.endDate],
    ["Budget", brief.budget],
    ["Placements", brief.placements.length > 0 ? "yes" : null],
  ]
    .filter(([, value]) => value === null || value === "" || value === undefined)
    .map(([name]) => String(name));
  add(
    "required",
    "Required fields present",
    missing.length === 0,
    "Client, campaign, objective, flight, budget, placements",
    `Missing: ${missing.join(", ")}`,
  );

  const datesValid = isIsoDate(brief.startDate) && isIsoDate(brief.endDate);
  add(
    "dates",
    "Flight dates are valid",
    datesValid,
    "Both dates use YYYY-MM-DD",
    "Start and end must be real dates in YYYY-MM-DD",
  );

  const start = brief.startDate ?? "";
  const end = brief.endDate ?? "";
  add(
    "date-order",
    "End date is on or after start date",
    datesValid && end >= start,
    `${formatDate(brief.startDate)} → ${formatDate(brief.endDate)}`,
    datesValid
      ? `End ${formatDate(brief.endDate)} is before start ${formatDate(brief.startDate)}`
      : "Cannot compare without valid dates",
  );

  add(
    "lead-time",
    "Start date is not in the past",
    datesValid && start >= options.demoDate,
    `Starts on or after demo date ${formatDate(options.demoDate)}`,
    datesValid
      ? `Start ${formatDate(brief.startDate)} is before demo date ${formatDate(options.demoDate)}`
      : "Cannot compare without valid dates",
  );

  add(
    "budget",
    `Budget meets minimum of ${MIN_BUDGET.toLocaleString("en-US")}`,
    brief.budget !== null && brief.budget >= MIN_BUDGET,
    formatMoney(brief.currency, brief.budget),
    brief.budget === null
      ? "No budget found"
      : `${formatMoney(brief.currency, brief.budget)} is below minimum`,
  );

  const unsupported = brief.placements
    .filter((placement) => !SUPPORTED_FORMATS.includes(placement.format))
    .map((placement) => placement.format || "(blank)");
  add(
    "formats",
    "Placement formats are supported",
    brief.placements.length > 0 && unsupported.length === 0,
    `${brief.placements.length} of ${brief.placements.length} formats supported`,
    brief.placements.length === 0
      ? "No placements to check"
      : `Unsupported format: ${unsupported.join(", ")}`,
  );

  const allPriced = brief.placements.every((placement) => placement.budget !== null);
  const sum = brief.placements.reduce((total, placement) => total + (placement.budget ?? 0), 0);
  add(
    "split",
    "Placement budgets add up to total",
    brief.placements.length > 0 && allPriced && sum === brief.budget,
    `Placements total ${formatMoney(brief.currency, sum)}`,
    allPriced
      ? `Placements total ${formatMoney(brief.currency, sum)}, budget is ${formatMoney(brief.currency, brief.budget)}`
      : "A placement has no budget",
  );

  return checks;
}

export function isValid(checks: readonly ValidationCheck[]): boolean {
  return checks.every((check) => check.status === "pass");
}

export function briefFields(brief: ExtractedBrief): { label: string; value: string | null }[] {
  return [
    { label: "Client", value: brief.client },
    { label: "Campaign", value: brief.campaign },
    { label: "Objective", value: brief.objective },
    { label: "Market", value: brief.market },
    { label: "Start date", value: brief.startDate ? formatDate(brief.startDate) : null },
    { label: "End date", value: brief.endDate ? formatDate(brief.endDate) : null },
    {
      label: "Budget",
      value: brief.budget === null ? null : formatMoney(brief.currency, brief.budget),
    },
    {
      label: "Placements",
      value: brief.placements.length > 0 ? `${brief.placements.length} line items` : null,
    },
  ];
}

// The one synthetic brief in this demo; the seeded booking is built from it.
export const VALID_SAMPLE = `Client: Fjord & Field
Campaign: Winter Layers Launch
Objective: Awareness
KPI: 1,200,000 impressions and target CTR of 0.8%
Market: Nordics
Flight: 2026-12-10 to 2027-01-20
Budget: EUR 48,000
Placements:
- Homepage billboard | Format: Display | Size: 970x250 | Budget: EUR 24,000 | Booked impressions: 600,000
- Category sponsored tiles | Format: Native | Size: tile | Budget: EUR 14,000 | Booked impressions: 350,000
- Pre-roll video | Format: Video | Size: 15s | Budget: EUR 10,000 | Booked impressions: 250,000`;

// Same brief, deliberately broken: end before start, unsupported format.
export const INVALID_SAMPLE = `Client: Fjord & Field
Campaign: Winter Layers Launch
Objective: Awareness
Market: Nordics
Flight: 2027-01-20 to 2026-12-10
Budget: EUR 48,000
Placements:
- Homepage billboard | Display 970x250 | EUR 28,000
- Podcast mid-roll | Audio 30s | EUR 20,000`;
