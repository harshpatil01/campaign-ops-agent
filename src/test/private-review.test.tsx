import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PrivateReview } from "@/components/ops/private-review";
import {
  bookingCsv,
  clarification,
  example,
  inspectBrief,
  suggestedName,
} from "@/features/campaign-ops/private-review";
import { VALID_SAMPLE } from "@/features/campaign-ops/brief";
import { VALID_FORM, serializeBrief } from "@/features/campaign-ops/brief-form";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const today = "2026-12-19";
const good = example(today, false);
const review = (s: string) => inspectBrief(s, today);

it("accepts both the labelled guided sample and compact placement rows", () => {
  expect(inspectBrief(serializeBrief(VALID_FORM), "2026-12-07").ready).toBe(true);
  expect(review(good).ready).toBe(true);
  expect(clarification(review(good))).toBe("");
  expect(review(VALID_SAMPLE).ready).toBe(false);
});
it("drafts only the actual questions", () => {
  const result = review(example(today, true));
  expect(result.questions).toHaveLength(3);
  expect(clarification(result)).toContain("ends before");
  expect(clarification(result)).toContain("EUR 1,000 below");
  expect(clarification(result)).toContain("Video 17s");
  expect(() => bookingCsv(result, "test", [])).toThrow();
});
it("handles common label aliases and non-ASCII names", () => {
  const result = review(
    good
      .replace("Client: North Pier", "Advertiser: Küste")
      .replace("Campaign:", "Campaign name:")
      .replace("Objective:", "Goal:")
      .replace(" to ", " – "),
  );
  expect(result.ready).toBe(true);
  expect(suggestedName(result.brief)).toBe("Küste_Trail-launch_DACH_2026-12");
});
it("does not pass unknown prose, contradictory labels or placeholders", () => {
  expect(review(good + "\nPlease run only on Friday").unmapped).toHaveLength(1);
  expect(review("Client: Another\n" + good).ready).toBe(false);
  expect(review(good.replace("DACH", "TBD")).ready).toBe(false);
  expect(review("Please book a banner").ready).toBe(false);
});
it("avoids cascading date questions when flight is absent", () => {
  const r = review(good.replace(/^Flight:.*$/m, ""));
  expect(r.questions).toHaveLength(1);
  expect(r.questions[0]).toContain("YYYY-MM-DD");
});
it("rejects ambiguous amounts, invalid placement quantities and conflicting currencies", () => {
  for (const s of [
    "USD 7,000",
    "EUR -7000",
    "EUR 7,00",
    "EUR 7.000,00",
    "EUR 7000 | Budget: EUR 7000",
  ])
    expect(review(good.replace("EUR 7,000", s)).ready).toBe(false);
  expect(review(good.replace("700000", "-1")).ready).toBe(false);
  expect(review(good.replace("EUR 12,000", "12,000")).ready).toBe(false);
});
it("compares split amounts in cents", () => {
  const r = review(
    good.replace("12,000", "12000.31").replace("7,000", "7000.10").replace("5,000", "5000.21"),
  );
  expect(r.ready).toBe(true);
  expect(r.delta).toBe(0);
});
it("exports one protected CSV row per placement including CPM and checks", () => {
  const csv = bookingCsv(review(good), "=SUM(1,2)", [true]);
  expect(csv.split("\r\n")).toHaveLength(3);
  expect(csv).toContain("'=SUM(1,2)");
  expect(csv).toContain('"10.00"');
  expect(csv).toContain('"Checked","Pending"');
});
it("keeps local edits out of network calls and invalidates old results", () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  render(<PrivateReview guided={false} />);
  fireEvent.click(screen.getByText("Try incomplete brief"));
  const email = screen.getByLabelText("Clarification email draft");
  fireEvent.change(email, { target: { value: "Edited draft" } });
  expect(email).toHaveValue("Edited draft");
  fireEvent.change(screen.getByLabelText("Brief text"), {
    target: { value: example("2099-01-01", false) },
  });
  expect(screen.queryByLabelText("Clarification email draft")).toBeNull();
  fireEvent.click(screen.getByText("Check brief"));
  expect(screen.getByText("Download draft CSV")).toBeEnabled();
  fireEvent.click(screen.getByText("Clear workspace"));
  expect(screen.getByLabelText("Brief text")).toHaveValue("");
  expect(screen.queryByText("Download draft CSV")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});
it("opens a blank guided form with no submission controls", () => {
  render(<PrivateReview guided />);
  expect(screen.getByLabelText(/Client/)).toHaveValue("");
  expect(screen.queryByRole("button", { name: /Send|Submit/ })).toBeNull();
});
