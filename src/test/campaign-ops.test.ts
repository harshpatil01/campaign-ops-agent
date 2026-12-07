import { describe, expect, it } from "vitest";

import {
  DEMO_DATE,
  INVALID_SAMPLE,
  VALID_SAMPLE,
  isValid,
  parseBrief,
  validateBrief,
} from "@/features/campaign-ops/brief";
import { createInitialState, demoReducer } from "@/features/campaign-ops/store";

const failedIds = (text: string, existingKeys: string[] = []) =>
  validateBrief(parseBrief(text), { demoDate: DEMO_DATE, existingKeys })
    .filter((check) => check.status === "fail")
    .map((check) => check.id);

describe("brief validation", () => {
  it("extracts fields from the valid sample and passes every check", () => {
    const brief = parseBrief(VALID_SAMPLE);
    expect(brief.client).toBe("Fjord & Field");
    expect(brief.startDate).toBe("2026-11-02");
    expect(brief.budget).toBe(36000);
    expect(brief.placements).toHaveLength(3);
    expect(failedIds(VALID_SAMPLE)).toEqual([]);
  });

  it("flags end-before-start and the unsupported format in the invalid sample", () => {
    expect(failedIds(INVALID_SAMPLE)).toEqual(["date-order", "formats"]);
  });

  it("flags a brief that is already in the queue", () => {
    expect(failedIds(VALID_SAMPLE, ["fjord & field|winter cabin essentials"])).toEqual([
      "duplicate",
    ]);
  });
});

describe("demo reducer", () => {
  const run = (text: string) => {
    const brief = parseBrief(text);
    return { brief, checks: validateBrief(brief, { demoDate: DEMO_DATE, existingKeys: [] }) };
  };

  it("starts with Fjord & Field pending review", () => {
    const first = createInitialState().bookings[0];
    expect(first?.brief.client).toBe("Fjord & Field");
    expect(first?.status).toBe("pending");
  });

  it("queues a valid brief as pending", () => {
    const state = demoReducer(createInitialState(), { type: "queue", ...run(VALID_SAMPLE) });
    expect(state.bookings).toHaveLength(4);
    expect(state.bookings[0]).toMatchObject({ id: "BK-1042", status: "pending" });
    expect(state.activity[0]?.kind).toBe("queued");
  });

  it("never lets an invalid brief into the queue", () => {
    const invalid = run(INVALID_SAMPLE);
    expect(isValid(invalid.checks)).toBe(false);
    const queued = demoReducer(createInitialState(), { type: "queue", ...invalid });
    expect(queued.bookings).toHaveLength(3);
    const blocked = demoReducer(createInitialState(), { type: "blocked", ...invalid });
    expect(blocked.bookings).toHaveLength(3);
    expect(blocked.blockedCount).toBe(1);
    expect(blocked.activity[0]?.kind).toBe("blocked");
  });

  it("approves and rejects with an optional note, then resets", () => {
    const approved = demoReducer(createInitialState(), { type: "approve", id: "BK-1041" });
    expect(approved.bookings[0]?.status).toBe("approved");
    expect(approved.activity[0]?.title).toBe("BK-1041 approved");

    const rejected = demoReducer(createInitialState(), {
      type: "reject",
      id: "BK-1041",
      note: " Dates clash ",
    });
    expect(rejected.bookings[0]).toMatchObject({ status: "rejected", reviewNote: "Dates clash" });
    const noNote = demoReducer(createInitialState(), { type: "reject", id: "BK-1041", note: "" });
    expect(noNote.bookings[0]).toMatchObject({ status: "rejected", reviewNote: null });

    const reset = demoReducer(rejected, { type: "reset" });
    expect(reset.bookings[0]?.status).toBe("pending");
    expect(reset.activity).toHaveLength(3);
  });
});
