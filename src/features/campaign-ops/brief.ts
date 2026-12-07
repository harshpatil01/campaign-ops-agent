// Pure, deterministic brief parsing and validation for the client-side demo.

export const DEMO_DATE = "2026-09-01";
export const MIN_BUDGET = 1000;
export const SUPPORTED_FORMATS: readonly string[] = [
  "Display 970x250",
  "Display 300x250",
  "Native tile",
  "Video 15s",
];

export interface Placement {
  name: string;
  format: string;
  budget: number | null;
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

export function briefKey(brief: ExtractedBrief): string {
  return `${brief.client ?? ""}|${brief.campaign ?? ""}`.toLowerCase();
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

export function parseBrief(text: string): ExtractedBrief {
  const fields = new Map<string, string>();
  const placements: Placement[] = [];
  let inPlacements = false;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (inPlacements && /^[-*•]/.test(line)) {
      const parts = line
        .replace(/^[-*•]\s*/, "")
        .split("|")
        .map((part) => part.trim());
      placements.push({
        name: parts[0] ?? "",
        format: parts[1] ?? "",
        budget: parseMoney(parts[2] ?? "").amount,
      });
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
  options: { demoDate: string; existingKeys: readonly string[] },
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

  const duplicate = options.existingKeys.includes(briefKey(brief));
  add(
    "duplicate",
    "Not already in the booking queue",
    !duplicate,
    "No matching client and campaign",
    "A booking for this client and campaign already exists",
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

export const VALID_SAMPLE = `Client: Fjord & Field
Campaign: Winter Cabin Essentials
Objective: Awareness
Market: Nordics
Flight: 2026-11-02 to 2026-11-29
Budget: EUR 36,000
Placements:
- Homepage billboard | Display 970x250 | EUR 18,000
- Sidebar MPU | Display 300x250 | EUR 8,000
- Pre-roll video | Video 15s | EUR 10,000`;

export const INVALID_SAMPLE = `Client: Fjord & Field
Campaign: Spring Garden Preview
Objective: Consideration
Market: Nordics
Flight: 2026-10-20 to 2026-10-05
Budget: EUR 22,000
Placements:
- Homepage billboard | Display 970x250 | EUR 12,000
- Podcast mid-roll | Audio 30s | EUR 10,000`;
