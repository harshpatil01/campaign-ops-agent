import {
  formatMoney,
  isIsoDate,
  MIN_BUDGET,
  parseBrief,
  SUPPORTED_FORMATS,
  validateBrief,
  type ExtractedBrief,
} from "./brief";

export const creativeChecks = [
  "Creative files match the booked sizes and durations",
  "Landing pages open in the target market",
  "Tracking links and measurement tags have been tested",
  "Creative deadlines and approval owner are confirmed",
];

export function localDate(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function example(today: string, broken: boolean) {
  const offset = (days: number) =>
    new Date(Date.parse(today) + days * 86400000).toISOString().slice(0, 10);
  return [
    "Client: North Pier",
    "Campaign: Trail launch",
    "Objective: Awareness",
    "Market: DACH",
    "Flight: " + offset(10) + " to " + offset(broken ? 5 : 40),
    "Budget: EUR 12,000",
    "Placements:",
    "- Homepage | Display 300x250 | EUR 7,000 | Booked impressions: 700000",
    broken
      ? "- Pre-roll | Video 17s | EUR 4,000"
      : "- Pre-roll | Video 15s | EUR 5,000 | Booked impressions: 250000",
  ].join("\n");
}

const aliases: Record<string, string> = {
  advertiser: "client",
  "client name": "client",
  "campaign name": "campaign",
  goal: "objective",
  "target market": "market",
  "flight dates": "flight",
  "total budget": "budget",
  "line items": "placements",
};
const known = [
  "client",
  "campaign",
  "objective",
  "market",
  "flight",
  "budget",
  "placements",
  "kpi",
  "additional notes",
];
const moneyPattern = /^(?:([A-Za-z]{3})\s+)?(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?$/;
const positive = (v: number | null) =>
  v !== null && v > 0 && Number.isSafeInteger(Math.round(v * 100));

export function inspectBrief(source: string, today: string) {
  const fields = new Map<string, string>();
  const issues = new Set<string>();
  const flag = (question: string) => issues.add(question);
  const items: string[] = [];
  const unmapped: number[] = [];
  let inItems = false;
  source.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    if (inItems && (/^[-*•]/.test(line) || line.includes("|"))) {
      items.push(line.replace(/^[-*•]\s*/, ""));
      return;
    }
    const match = /^([A-Za-z ]+)\s*[:=]\s*(.*)$/.exec(line);
    if (!match) {
      unmapped.push(i + 1);
      return;
    }
    const label = match[1]!.trim().toLowerCase();
    const key = Object.hasOwn(aliases, label) ? aliases[label]! : label;
    if (!known.includes(key)) {
      unmapped.push(i + 1);
      return;
    }
    if (fields.has(key))
      flag("Please confirm which " + key + " entry to use. It appears more than once.");
    inItems = key === "placements";
    let value = match[2]!.trim();
    if (inItems && value) unmapped.push(i + 1);
    if (key === "flight") value = value.replace(/\s+[–—-]\s+/, " to ");
    fields.set(key, value);
  });
  const normalized = [...fields]
    .filter(([k]) => k !== "placements")
    .map(([k, v]) => k + ": " + v)
    .concat("Placements:", ...items.map((item) => "- " + item))
    .join("\n");
  const brief = parseBrief(normalized);
  const checks = validateBrief(brief, { demoDate: today });
  const failed = (id: string) => checks.some((c) => c.id === id && c.status === "fail");
  const missing = (["client", "campaign", "objective", "market"] as const).filter(
    (k) => !brief[k] || /^(tbd|n\/a|unknown|pending|-)$/i.test(brief[k]!),
  );
  if (missing.length) flag("Could you confirm the " + missing.join(", ") + "?");
  if (failed("dates")) flag("What are the confirmed start and end dates (YYYY-MM-DD)?");
  else if (failed("date-order"))
    flag("The flight ends before it starts. Could you confirm both dates?");
  else if (failed("lead-time"))
    flag("The proposed start date has passed. What is the revised start date?");
  const total = moneyPattern.exec(fields.get("budget") ?? "");
  const goodTotal = !!total?.[1] && positive(brief.budget);
  if (!goodTotal) {
    flag(
      "Please confirm the total budget with a three-letter currency code, for example EUR 12,000.",
    );
    brief.budget = null;
  } else if (failed("budget"))
    flag(
      "The budget is below the configured minimum of " +
        MIN_BUDGET +
        ". Can you confirm the amount or an exception?",
    );
  if (!items.length)
    flag("Please list each placement, its format, size or duration, and allocated budget.");
  let priced = true;
  const names = new Set<string>();
  brief.placements.forEach((p, i) => {
    const ref = "Placement " + (i + 1);
    const parts = items[i]!.split("|")
      .slice(1)
      .map((s) => s.trim());
    const labeled = parts.filter((s) => /^budget\s*:/i.test(s));
    const cost = labeled.length ? labeled[0]!.replace(/^budget\s*:\s*/i, "") : (parts[1] ?? "");
    const money = moneyPattern.exec(cost);
    const name = p.name.toLowerCase();
    if (!name || names.has(name))
      flag(ref + " needs a distinct placement name. What should we use?");
    names.add(name);
    if (!SUPPORTED_FORMATS.includes(p.format))
      flag(
        ref +
          " (" +
          (p.format || "format missing") +
          "): which supported format and size should we use?",
      );
    const codes = parts.filter((s) => /^booked impressions\s*:/i.test(s));
    if (
      codes.length &&
      (!/^booked impressions:\s*(?:\d+|\d{1,3}(?:,\d{3})+)$/i.test(codes[0]!) ||
        !p.impressions ||
        !Number.isSafeInteger(p.impressions))
    ) {
      p.impressions = null;
      flag(ref + ": please confirm a positive whole number of booked impressions.");
    }
    if (!money || !positive(p.budget) || (money[1] && money[1].toUpperCase() !== brief.currency)) {
      priced = false;
      p.budget = null;
      flag(ref + ": please confirm a positive allocation in the campaign currency.");
    }
    const tags = parts
      .filter((s) => s.includes(":"))
      .map((s) => s.split(":")[0]!.trim().toLowerCase());
    const plain = parts.length - tags.length;
    if (
      new Set(tags).size !== tags.length ||
      tags.some((k) => !["format", "size", "budget", "booked impressions"].includes(k)) ||
      plain !== Number(!tags.includes("format")) + Number(!tags.includes("budget")) ||
      (tags.includes("size") && !tags.includes("format"))
    )
      flag(ref + ": please confirm the format, size and budget in one unambiguous placement row.");
  });
  const allocated = brief.placements.reduce((n, p) => n + Math.round((p.budget ?? 0) * 100), 0);
  const delta =
    priced && goodTotal && items.length
      ? (Math.round(brief.budget! * 100) - allocated) / 100
      : null;
  if (delta)
    flag(
      "Placement budgets are " +
        formatMoney(brief.currency, Math.abs(delta)) +
        (delta > 0 ? " below" : " above") +
        " the total. How should the split change?",
    );
  const questions = [...issues];
  return {
    brief,
    questions,
    unmapped,
    delta,
    ready: !questions.length && !unmapped.length,
    kpi: fields.get("kpi") ?? "",
    notes: fields.get("additional notes") ?? "",
  };
}

export type Review = ReturnType<typeof inspectBrief>;

export function clarification(review: Review) {
  if (!review.questions.length) return "";
  const campaign = review.brief.campaign;
  return [
    "Subject: Campaign details to confirm" + (campaign ? " – " + campaign : ""),
    "",
    "Hi team,",
    "",
    "Could you clarify the following before we prepare the booking?",
    "",
    ...review.questions.map((q, i) => i + 1 + ". " + q),
    "",
    "Thanks for your help.",
  ].join("\n");
}

export function suggestedName(b: ExtractedBrief) {
  return [b.client, b.campaign, b.market, isIsoDate(b.startDate) ? b.startDate.slice(0, 7) : ""]
    .filter(Boolean)
    .map((s) =>
      s!
        .trim()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, ""),
    )
    .filter(Boolean)
    .join("_");
}

export function bookingCsv(review: Review, name: string, checks: boolean[]) {
  if (!review.ready || !name.trim()) throw Error("Resolve the brief before exporting.");
  const b = review.brief;
  const rows = [
    [
      "Draft name",
      "Client",
      "Campaign",
      "Objective",
      "Market",
      "Start",
      "End",
      "Currency",
      "Total campaign budget (repeated)",
      "Placement",
      "Format",
      "Allocation",
      "Impressions",
      "CPM",
      "KPI",
      "Notes",
      ...creativeChecks,
    ],
    ...b.placements.map((p) => [
      name,
      b.client,
      b.campaign,
      b.objective,
      b.market,
      b.startDate,
      b.endDate,
      b.currency,
      b.budget,
      p.name,
      p.format,
      p.budget,
      p.impressions,
      p.impressions ? ((p.budget! * 1000) / p.impressions).toFixed(2) : "",
      review.kpi,
      review.notes,
      ...creativeChecks.map((_, i) => (checks[i] ? "Checked" : "Pending")),
    ]),
  ];
  return rows
    .map((row) =>
      row
        .map((v) => {
          const s = String(v ?? "");
          return (
            '"' +
            (/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]/u.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
}
