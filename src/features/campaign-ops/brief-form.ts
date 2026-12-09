// Guided intake form: pure state and serialization into the labeled brief text
// that parseBrief and the n8n workflow already read.

import { SUPPORTED_FORMATS } from "./brief";

export interface PlacementRow {
  id: number;
  name: string;
  format: string;
  budget: string;
}

export interface BriefForm {
  client: string;
  campaign: string;
  objective: string;
  kpi: string;
  // One of MARKETS, or "" when not specified.
  market: string;
  // Used only while market is OTHER_MARKET.
  marketOther: string;
  startDate: string;
  endDate: string;
  currency: string;
  budget: string;
  notes: string;
  placements: PlacementRow[];
}

export const MAX_PLACEMENTS = 8;

export const OTHER_MARKET = "Other";
export const MARKETS: readonly string[] = [
  "Nordics",
  "DACH",
  "UK & Ireland",
  "Benelux",
  "France",
  "Southern Europe",
  "North America",
  "APAC",
  OTHER_MARKET,
];

// Rule: "Other" needs the visitor's own market text; the word "Other" is never sent.
export function marketMissing(form: Pick<BriefForm, "market" | "marketOther">): boolean {
  return form.market === OTHER_MARKET && oneLine(form.marketOther) === "";
}

export function marketValue(form: Pick<BriefForm, "market" | "marketOther">): string {
  return oneLine(form.market === OTHER_MARKET ? form.marketOther : form.market);
}

// The valid synthetic sample as form values; serializes to VALID_SAMPLE exactly.
export const VALID_FORM: BriefForm = {
  client: "Fjord & Field",
  campaign: "Winter Layers Launch",
  objective: "Awareness",
  kpi: "1,200,000 impressions and target CTR of 0.8%",
  market: "Nordics",
  marketOther: "",
  startDate: "2026-12-10",
  endDate: "2027-01-20",
  currency: "EUR",
  budget: "48000",
  notes: "",
  placements: [
    { id: 1, name: "Homepage billboard", format: "Display 970x250", budget: "24000" },
    { id: 2, name: "Category sponsored tiles", format: "Native tile", budget: "14000" },
    { id: 3, name: "Pre-roll video", format: "Video 15s", budget: "10000" },
  ],
};

export function addPlacement(form: BriefForm): BriefForm {
  if (form.placements.length >= MAX_PLACEMENTS) return form;
  const id = form.placements.reduce((max, row) => Math.max(max, row.id), 0) + 1;
  return {
    ...form,
    placements: [...form.placements, { id, name: "", format: SUPPORTED_FORMATS[0] ?? "", budget: "" }],
  };
}

// Rule: a brief always keeps at least one placement row.
export function removePlacement(form: BriefForm, id: number): BriefForm {
  if (form.placements.length <= 1) return form;
  return { ...form, placements: form.placements.filter((row) => row.id !== id) };
}

function toAmount(value: string): number | null {
  if (value.trim() === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

// Every value sits on one line so free text can never be read as another field.
function oneLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function money(currency: string, value: string): string {
  const amount = toAmount(value);
  if (amount === null) return "";
  const code = currency.replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 3);
  return `${code} ${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`.trim();
}

export function serializeBrief(form: BriefForm): string {
  const lines = [
    `Client: ${oneLine(form.client)}`,
    `Campaign: ${oneLine(form.campaign)}`,
    `Objective: ${oneLine(form.objective)}`,
    `KPI: ${oneLine(form.kpi)}`,
    `Market: ${marketValue(form)}`,
    `Flight: ${form.startDate.trim()} to ${form.endDate.trim()}`,
    `Budget: ${money(form.currency, form.budget)}`,
  ];
  const notes = oneLine(form.notes);
  if (notes) lines.push(`Additional notes: ${notes}`);
  lines.push("Placements:");
  for (const row of form.placements) {
    const name = oneLine(row.name.replace(/\|/g, "/"));
    lines.push(`- ${name} | ${row.format} | ${money(form.currency, row.budget)}`);
  }
  return lines.join("\n");
}

export interface Allocation {
  budget: number | null;
  allocated: number;
  // Budget minus allocated: 0 matches, positive is unallocated, negative is over.
  difference: number | null;
}

export function allocation(form: BriefForm): Allocation {
  const budget = toAmount(form.budget);
  const allocated = form.placements.reduce((sum, row) => sum + (toAmount(row.budget) ?? 0), 0);
  return { budget, allocated, difference: budget === null ? null : budget - allocated };
}
