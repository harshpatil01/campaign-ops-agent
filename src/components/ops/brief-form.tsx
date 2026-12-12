import { AlertTriangle, CheckCircle2, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FORMAT_FAMILIES, formatMoney, sizesFor } from "@/features/campaign-ops/brief";
import {
  MARKETS,
  MAX_PLACEMENTS,
  OTHER_MARKET,
  addPlacement,
  allocation,
  marketMissing,
  removePlacement,
  withFormat,
  type BriefForm,
  type PlacementRow,
} from "@/features/campaign-ops/brief-form";
import { cn } from "@/lib/utils";

function FieldLabel({
  htmlFor,
  required = false,
  optional = false,
  small = false,
  children,
}: {
  htmlFor: string;
  required?: boolean;
  optional?: boolean;
  small?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Label htmlFor={htmlFor} className={cn(small && "text-xs text-muted-foreground")}>
      {children}
      {required && (
        <span aria-hidden className="ml-0.5 text-destructive">
          *
        </span>
      )}
      {optional && <span className="ml-1 font-normal text-muted-foreground">(optional)</span>}
    </Label>
  );
}

const NO_MARKET = "none";

function SectionHeading({
  step,
  aside,
  children,
}: {
  step: number;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
      <h3 className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em]">
        <span
          aria-hidden
          className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] tracking-normal text-primary-foreground"
        >
          {step}
        </span>
        <span className="sr-only">Step {step}: </span>
        {children}
      </h3>
      {aside}
    </div>
  );
}

export function BriefFormFields({
  form,
  onChange,
  disabled,
}: {
  form: BriefForm;
  onChange: (next: BriefForm) => void;
  disabled: boolean;
}) {
  const set = <K extends keyof BriefForm>(key: K, value: BriefForm[K]) =>
    onChange({ ...form, [key]: value });
  const setRow = (id: number, patch: Partial<PlacementRow>) =>
    set(
      "placements",
      form.placements.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );

  const currency = form.currency || null;
  const { budget, allocated, difference } = allocation(form);
  const tone =
    difference === null ? "muted" : difference === 0 ? "match" : difference > 0 ? "under" : "over";
  const share = budget && budget > 0 ? Math.min(100, (allocated / budget) * 100) : 0;

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-5">
      <legend className="sr-only">Campaign brief</legend>

      <div className="space-y-3">
        <SectionHeading
          step={1}
          aside={
            <p className="text-xs text-muted-foreground">
              <span aria-hidden className="text-destructive">
                *
              </span>{" "}
              Required
            </p>
          }
        >
          Campaign
        </SectionHeading>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="brief-client" required>
              Client
            </FieldLabel>
            <Input
              id="brief-client"
              value={form.client}
              onChange={(event) => set("client", event.target.value)}
              placeholder="e.g. Fjord & Field"
              maxLength={80}
              required
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="brief-campaign" required>
              Campaign name
            </FieldLabel>
            <Input
              id="brief-campaign"
              value={form.campaign}
              onChange={(event) => set("campaign", event.target.value)}
              placeholder="e.g. Winter Layers Launch"
              maxLength={80}
              required
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="brief-objective" required>
              Objective
            </FieldLabel>
            <Input
              id="brief-objective"
              value={form.objective}
              onChange={(event) => set("objective", event.target.value)}
              placeholder="e.g. Awareness"
              maxLength={60}
              required
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="brief-market" optional>
              Market
            </FieldLabel>
            <Select
              value={form.market || NO_MARKET}
              onValueChange={(value) => set("market", value === NO_MARKET ? "" : value)}
            >
              <SelectTrigger id="brief-market">
                <SelectValue>{form.market || "Not specified"}</SelectValue>
              </SelectTrigger>
              <SelectContent className="paper">
                <SelectItem value={NO_MARKET}>Not specified</SelectItem>
                {MARKETS.map((market) => (
                  <SelectItem key={market} value={market}>
                    {market}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.market === OTHER_MARKET && (
              <div className="space-y-1 pt-1 motion-safe:animate-in motion-safe:fade-in">
                <FieldLabel htmlFor="brief-market-other" required small>
                  Custom market
                </FieldLabel>
                <Input
                  id="brief-market-other"
                  value={form.marketOther}
                  onChange={(event) => set("marketOther", event.target.value)}
                  placeholder="e.g. Baltics"
                  maxLength={60}
                  required
                  aria-invalid={marketMissing(form)}
                  aria-describedby={marketMissing(form) ? "brief-market-other-hint" : undefined}
                />
                {marketMissing(form) && (
                  <p id="brief-market-other-hint" className="text-xs font-medium text-destructive">
                    Enter a market, or choose another option.
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <FieldLabel htmlFor="brief-kpi" required>
              KPI
            </FieldLabel>
            <Input
              id="brief-kpi"
              value={form.kpi}
              onChange={(event) => set("kpi", event.target.value)}
              placeholder="e.g. 1,200,000 impressions and target CTR of 0.8%"
              maxLength={160}
              required
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <SectionHeading step={2}>Flight &amp; budget</SectionHeading>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="brief-start" required>
              Start date
            </FieldLabel>
            <Input
              id="brief-start"
              type="date"
              value={form.startDate}
              onChange={(event) => set("startDate", event.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="brief-end" required>
              End date
            </FieldLabel>
            <Input
              id="brief-end"
              type="date"
              value={form.endDate}
              onChange={(event) => set("endDate", event.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="brief-currency" required>
              Currency
            </FieldLabel>
            <Input
              id="brief-currency"
              value={form.currency}
              onChange={(event) =>
                set("currency", event.target.value.replace(/[^A-Za-z]/g, "").toUpperCase())
              }
              placeholder="EUR"
              pattern="[A-Z]{3}"
              title="Three-letter currency code, e.g. EUR"
              maxLength={3}
              autoCapitalize="characters"
              className="font-mono"
              required
            />
          </div>
          <div className="space-y-1.5">
            <FieldLabel htmlFor="brief-budget" required>
              Total budget
            </FieldLabel>
            <Input
              id="brief-budget"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={form.budget}
              onChange={(event) => set("budget", event.target.value)}
              placeholder="e.g. 48000"
              className="tabular-nums"
              required
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <SectionHeading
          step={3}
          aside={
            <p className="text-xs text-muted-foreground">
              {form.placements.length} of {MAX_PLACEMENTS} max
            </p>
          }
        >
          Placements
        </SectionHeading>
        <ol className="space-y-2">
          {form.placements.map((row, index) => {
            const n = index + 1;
            return (
              <li key={row.id}>
                <fieldset className="min-w-0 rounded-md border border-border bg-muted/40 p-2.5">
                  <legend className="sr-only">Placement {n}</legend>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
                    <div className="space-y-1">
                      <FieldLabel htmlFor={`placement-name-${row.id}`} required small>
                        Placement {n} name
                      </FieldLabel>
                      <Input
                        id={`placement-name-${row.id}`}
                        value={row.name}
                        onChange={(event) => setRow(row.id, { name: event.target.value })}
                        placeholder="e.g. Homepage billboard"
                        maxLength={80}
                        className="bg-card"
                        required
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove placement ${n}`}
                      disabled={form.placements.length <= 1}
                      onClick={() => onChange(removePlacement(form, row.id))}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <FieldLabel htmlFor={`placement-format-${row.id}`} required small>
                        Ad format
                      </FieldLabel>
                      <Select
                        value={row.format}
                        onValueChange={(format) => setRow(row.id, withFormat(format))}
                      >
                        <SelectTrigger id={`placement-format-${row.id}`} className="bg-card">
                          <SelectValue placeholder="Choose a format">
                            {row.format || undefined}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="paper">
                          {FORMAT_FAMILIES.map((family) => (
                            <SelectItem key={family} value={family}>
                              {family}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <FieldLabel htmlFor={`placement-size-${row.id}`} required small>
                        Size / variant
                      </FieldLabel>
                      {/* Remounts per format and ignores the empty value Radix emits while options swap. */}
                      <Select
                        key={row.format}
                        value={row.size}
                        onValueChange={(size) => {
                          if (size) setRow(row.id, { size });
                        }}
                      >
                        <SelectTrigger id={`placement-size-${row.id}`} className="bg-card">
                          <SelectValue placeholder="Choose a size">
                            {row.size || undefined}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="paper">
                          {sizesFor(row.format).map((size) => (
                            <SelectItem key={size} value={size}>
                              {size}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <FieldLabel htmlFor={`placement-budget-${row.id}`} required small>
                        Budget{form.currency ? ` (${form.currency})` : ""}
                      </FieldLabel>
                      <Input
                        id={`placement-budget-${row.id}`}
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        value={row.budget}
                        onChange={(event) => setRow(row.id, { budget: event.target.value })}
                        placeholder="e.g. 24000"
                        className="bg-card tabular-nums"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <FieldLabel htmlFor={`placement-impressions-${row.id}`} optional small>
                        Booked impressions
                      </FieldLabel>
                      <Input
                        id={`placement-impressions-${row.id}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        value={row.impressions}
                        onChange={(event) => setRow(row.id, { impressions: event.target.value })}
                        placeholder="e.g. 600000"
                        className="bg-card tabular-nums"
                      />
                    </div>
                  </div>
                </fieldset>
              </li>
            );
          })}
        </ol>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={form.placements.length >= MAX_PLACEMENTS}
          onClick={() => onChange(addPlacement(form))}
        >
          <Plus aria-hidden /> Add placement
        </Button>

        <div
          role="status"
          className={cn(
            "rounded-md border px-3 py-3 transition-colors duration-300",
            tone === "match" && "border-brand/50 bg-brand-soft",
            tone === "under" && "border-warning/50 bg-warning-soft",
            tone === "over" && "border-destructive/40 bg-danger-soft",
            tone === "muted" && "border-border",
          )}
        >
          <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Allocation total
          </p>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="text-base">
              <span className="text-muted-foreground">Allocated </span>
              <span className="font-semibold tabular-nums">{formatMoney(currency, allocated)}</span>
              <span className="text-muted-foreground"> of </span>
              <span className="font-semibold tabular-nums">
                {budget === null ? "no budget yet" : formatMoney(currency, budget)}
              </span>
            </p>
            <p
              className={cn(
                "flex items-center gap-1 text-sm font-semibold",
                tone === "match" && "text-brand-strong",
                tone === "under" && "text-warning-strong",
                tone === "over" && "text-destructive",
                tone === "muted" && "text-muted-foreground",
              )}
            >
              {tone === "match" && <CheckCircle2 className="size-4" aria-hidden />}
              {(tone === "under" || tone === "over") && (
                <AlertTriangle className="size-4" aria-hidden />
              )}
              {tone === "match" && "Matches total budget"}
              {tone === "under" && `${formatMoney(currency, difference)} unallocated`}
              {tone === "over" && `${formatMoney(currency, -(difference ?? 0))} over budget`}
              {tone === "muted" && "Enter a total budget"}
            </p>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-card" aria-hidden>
            <div
              className={cn(
                "h-full rounded-full transition-[width,background-color] duration-300",
                tone === "match" && "bg-brand-strong",
                tone === "under" && "bg-warning-strong",
                tone === "over" && "bg-destructive",
              )}
              style={{ width: `${tone === "over" ? 100 : share}%` }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <SectionHeading step={4}>Notes</SectionHeading>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="brief-notes" optional>
            Additional notes
          </FieldLabel>
          <Textarea
            id="brief-notes"
            value={form.notes}
            onChange={(event) => set("notes", event.target.value)}
            placeholder="e.g. Creative arrives two days before launch"
            rows={2}
            maxLength={400}
            className="resize-y"
          />
        </div>
      </div>
    </fieldset>
  );
}
