import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCheck, Copy, Download, ShieldCheck } from "lucide-react";
import { BriefFormFields } from "./brief-form";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { briefFields, formatMoney, SUPPORTED_FORMATS } from "@/features/campaign-ops/brief";
import { serializeBrief, VALID_FORM, type BriefForm } from "@/features/campaign-ops/brief-form";
import {
  bookingCsv,
  clarification,
  creativeChecks,
  example,
  inspectBrief,
  localDate,
  suggestedName,
  type Review,
} from "@/features/campaign-ops/private-review";

const blank: BriefForm = {
  ...VALID_FORM,
  client: "",
  campaign: "",
  objective: "",
  kpi: "",
  market: "",
  startDate: "",
  endDate: "",
  budget: "",
  placements: [{ ...VALID_FORM.placements[0]!, name: "", budget: "", impressions: "" }],
};
const panel = "min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6";
const hint = "text-sm leading-relaxed text-muted-foreground";

function CopyText({ text }: { text: string }) {
  const [status, setStatus] = useState("");
  useEffect(() => setStatus(""), [text]);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="outline"
        disabled={!text.trim()}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setStatus("Copied to clipboard");
          } catch {
            setStatus("Select the text above and copy it manually.");
          }
        }}
      >
        <Copy />
        Copy draft
      </Button>
      <span role="status" className={hint}>
        {status}
      </span>
    </div>
  );
}

function Findings({ result }: { result: Review }) {
  const b = result.brief;
  const [draft, setDraft] = useState(() => clarification(result));
  const [name, setName] = useState(() => suggestedName(b));
  const [checked, setChecked] = useState(() => creativeChecks.map(() => false));
  function download() {
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", bookingCsv(result, name, checked)], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "booking-draft.csv";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return (
    <div className="min-w-0 space-y-4">
      <section className={panel}>
        <h2 className="font-display text-4xl" role="status">
          {result.ready ? "Ready for human review" : "Needs clarification"}
        </h2>
        {result.unmapped.length > 0 && (
          <p className="rounded-lg bg-warning-soft p-3 text-sm text-warning-strong">
            Unrecognised lines: {result.unmapped.join(", ")}. Relabel these before relying on the
            draft. Only labelled fields and placement rows are checked.
          </p>
        )}
        {result.questions.length > 0 && (
          <ol className="list-decimal space-y-2 pl-5 text-sm marker:text-warning-strong">
            {result.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        )}
        <dl className="grid gap-2 text-sm">
          {briefFields(b).map((f) => (
            <div
              key={f.label}
              className="flex flex-wrap justify-between gap-2 border-b border-border py-1"
            >
              <dt className="text-muted-foreground">{f.label}</dt>
              <dd className="min-w-0 [overflow-wrap:anywhere]">{f.value ?? "Not supplied"}</dd>
            </div>
          ))}
        </dl>
        {b.placements.map((p, i) => (
          <div key={i} className="rounded-md bg-muted p-3 text-sm [overflow-wrap:anywhere]">
            <strong>{p.name || "Unnamed placement"}</strong> · {p.format}
            <p>
              {formatMoney(b.currency, p.budget)}
              {p.impressions && p.budget
                ? " · " +
                  p.impressions.toLocaleString("en-GB") +
                  " impressions · " +
                  formatMoney(b.currency, Number(((p.budget * 1000) / p.impressions).toFixed(2))) +
                  " CPM"
                : ""}
            </p>
          </div>
        ))}
        {result.delta === 0 && (
          <p className="flex items-center gap-2 text-sm text-brand-strong">
            <CheckCheck size={17} />
            Placement budgets match the total.
          </p>
        )}
      </section>
      {!!result.questions.length && (
        <section className={panel}>
          <h2 className="font-display text-3xl">Clarification email</h2>
          <p className={hint}>
            Edit before copying. The draft uses only recognised fields and sends nothing.
          </p>
          <Textarea
            aria-label="Clarification email draft"
            className="min-h-72 text-sm"
            spellCheck={false}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <CopyText text={draft} />
        </section>
      )}
      {result.ready && (
        <section className={panel}>
          <h2 className="font-display text-3xl">Booking draft</h2>
          <label className="grid gap-2 text-sm">
            Suggested campaign name
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <h3 className="font-medium">
            Creative readiness · {checked.filter(Boolean).length}/{creativeChecks.length}
          </h3>
          {creativeChecks.map((task, i) => (
            <label key={task} className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-1 accent-brand"
                checked={checked[i]}
                onChange={() => setChecked(checked.map((v, j) => (j === i ? !v : v)))}
              />
              {task}
            </label>
          ))}
          <p className={hint}>
            One row per placement. The CSV includes notes and pending checks. Review before sharing.
            No campaign is booked.
          </p>
          <Button disabled={!name.trim()} onClick={download}>
            <Download />
            Download draft CSV
          </Button>
        </section>
      )}
    </div>
  );
}

export function PrivateReview({ guided }: { guided: boolean }) {
  const [source, setSource] = useState("");
  const [form, setForm] = useState(blank);
  const [result, setResult] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [session, setSession] = useState(0);
  function invalidate() {
    setResult(null);
    setError("");
  }
  function clear() {
    invalidate();
    setSource("");
    setForm(blank);
    setSession((v) => v + 1);
  }
  useEffect(() => {
    const discard = () => {
      setSource("");
      setForm(blank);
      setResult(null);
      setError("");
      setSession((v) => v + 1);
    };
    window.addEventListener("pagehide", discard);
    return () => window.removeEventListener("pagehide", discard);
  }, []);
  function inspect(text: string) {
    invalidate();
    if (!text.trim()) return setError("Paste a labelled brief or try an example.");
    if (text.length > 10000) return setError("Please shorten the brief to 10,000 characters.");
    if (guided) {
      const amounts = [form.budget, ...form.placements.map((p) => p.budget)];
      if (amounts.some((a) => a && !/^\d+(?:\.\d{1,2})?$/.test(a)))
        return setError("Use positive amounts with up to two decimal places.");
      if (form.placements.some((p) => p.impressions && !/^[1-9]\d*$/.test(p.impressions)))
        return setError("Use positive whole numbers for impressions or leave blank.");
    }
    setRevision((v) => v + 1);
    setResult(inspectBrief(text, localDate(new Date())));
    requestAnimationFrame(() => document.getElementById("findings")?.focus());
  }
  const check = () => inspect(guided ? serializeBrief(form) : source);
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" search={{}} className="flex items-center gap-2 text-sm">
          <ArrowLeft size={16} />
          Campaign Ops Agent
        </Link>
        <Button variant="outline" size="sm" onClick={clear}>
          Clear workspace
        </Button>
      </header>
      <div className="space-y-3">
        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-brand-strong">
          <ShieldCheck size={16} />
          Private workspace
        </p>
        <h1 className="font-display text-5xl sm:text-6xl">
          {guided ? "Prepare a booking" : "Check a campaign brief"}
        </h1>
        <p className={hint}>
          This tool checks your input in this tab. No submission to n8n or the public log. Leaving
          clears your work. Use authorised data only.
        </p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className={panel} key={session} autoCorrect="off" spellCheck={false}>
          {guided ? (
            <BriefFormFields
              disabled={false}
              form={form}
              onChange={(v) => {
                setForm(v);
                invalidate();
              }}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label htmlFor="private-brief" className="font-medium">
                  Brief text
                </label>
                {!source.trim() && (
                  <div className="flex flex-wrap gap-2">
                    {[true, false].map((broken) => (
                      <Button
                        key={String(broken)}
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const text = example(localDate(new Date()), broken);
                          setSource(text);
                          inspect(text);
                        }}
                      >
                        {broken ? "Try incomplete brief" : "Try valid brief"}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
              <p className={hint}>
                Use one label per line. Edit the text to fix an issue and recheck. Free-form prose
                may need reformatting.
              </p>
              <Textarea
                id="private-brief"
                autoComplete="off"
                value={source}
                onChange={(e) => {
                  setSource(e.target.value);
                  invalidate();
                }}
                className="min-h-80 font-mono text-sm leading-6"
                placeholder={
                  "Client: …\nCampaign: …\nObjective: …\nMarket: …\nFlight: YYYY-MM-DD to YYYY-MM-DD\nBudget: EUR 12,000\nPlacements:\n- Homepage | Display 300x250 | EUR 12,000"
                }
              />
            </>
          )}
          <details className={hint}>
            <summary className="cursor-pointer">What gets checked?</summary>
            <p className="mt-2">
              Required fields, market, dates relative to today, a minimum budget of 1,000 in the
              stated currency, matching allocations and supported formats. Amounts use a decimal
              point. Placement amounts inherit the campaign currency if omitted.
            </p>
            <p className="mt-2">{SUPPORTED_FORMATS.join(" · ")}</p>
            <p className="mt-2">
              KPI and additional notes are carried into drafts without interpreting their contents.
              Review any special terms yourself.
            </p>
          </details>
          {error && (
            <p role="alert" className="text-warning-strong">
              {error}
            </p>
          )}
          <Button className="w-full" disabled={!!result} onClick={check}>
            {result ? "Checked · edit to recheck" : "Check brief"}
          </Button>
        </section>
        <div id="findings" tabIndex={-1} className="min-w-0 scroll-mt-4 focus:outline-none">
          {result ? (
            <Findings key={revision} result={result} />
          ) : (
            <div className={panel + " stage-grid"}>
              <h2 className="font-display text-3xl">Review before booking</h2>
              <p className={hint}>
                Check the brief to see missing details and conflicting instructions. Copy an
                editable follow-up email or download a validated draft for your team.
              </p>
              <p className="text-xs text-muted-foreground">
                Editing the brief resets any email edits and checklist progress.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
