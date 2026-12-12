import { describe, expect, it } from "vitest";

import {
  DEMO_DATE,
  FORMAT_FAMILIES,
  INVALID_SAMPLE,
  SUPPORTED_FORMATS,
  VALID_SAMPLE,
  sizesFor,
  isValid,
  parseBrief,
  validateBrief,
} from "@/features/campaign-ops/brief";
import {
  MARKETS,
  VALID_FORM,
  marketMissing,
  addPlacement,
  impressionsValue,
  withFormat,
  allocation,
  removePlacement,
  serializeBrief,
} from "@/features/campaign-ops/brief-form";
import { createInitialState, demoReducer } from "@/features/campaign-ops/store";

const failedIds = (text: string) =>
  validateBrief(parseBrief(text), { demoDate: DEMO_DATE })
    .filter((check) => check.status === "fail")
    .map((check) => check.id);

describe("brief validation", () => {
  it("extracts fields from the valid sample and passes every check", () => {
    const brief = parseBrief(VALID_SAMPLE);
    expect(brief.client).toBe("Fjord & Field");
    expect(brief.startDate).toBe("2026-12-10");
    expect(brief.endDate).toBe("2027-01-20");
    expect(brief.budget).toBe(48000);
    expect(brief.placements).toHaveLength(3);
    expect(failedIds(VALID_SAMPLE)).toEqual([]);
  });

  it("includes the KPI required by the live workflow in the default valid sample", () => {
    expect(VALID_SAMPLE).toContain("KPI: 1,200,000 impressions and target CTR of 0.8%");
  });

  it("flags end-before-start and the unsupported format in the invalid sample", () => {
    expect(failedIds(INVALID_SAMPLE)).toEqual(["date-order", "formats"]);
  });

  it("offers exactly the agreed Display, Native and Video variants", () => {
    expect(SUPPORTED_FORMATS).toEqual([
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
    ]);
    expect(FORMAT_FAMILIES).toEqual(["Display", "Native", "Video"]);
    for (const format of SUPPORTED_FORMATS) {
      expect(FORMAT_FAMILIES).toContain(format.split(" ")[0]);
    }
  });

  it("accepts every offered format and still blocks other families", () => {
    const withFormat = (format: string) => {
      const [family = "", ...size] = format.split(" ");
      return VALID_SAMPLE.replace(
        "Format: Display | Size: 970x250",
        `Format: ${family} | Size: ${size.join(" ")}`,
      );
    };
    for (const format of SUPPORTED_FORMATS) {
      expect(failedIds(withFormat(format))).toEqual([]);
    }
    for (const format of ["Audio 30s", "Social story", "Display 1x1", "Video 60s"]) {
      expect(failedIds(withFormat(format))).toEqual(["formats"]);
    }
  });

  it("still reads pasted placements in the older combined format, without impressions", () => {
    const brief = parseBrief(
      VALID_SAMPLE.replace(/^- (.+?) \| Format: (\S+) \| Size: (\S+) \| Budget: ([^|]+?) \|.*$/gm, "- $1 | $2 $3 | $4"),
    );
    expect(brief.placements).toEqual([
      { name: "Homepage billboard", format: "Display 970x250", budget: 24000, impressions: null },
      { name: "Category sponsored tiles", format: "Native tile", budget: 14000, impressions: null },
      { name: "Pre-roll video", format: "Video 15s", budget: 10000, impressions: null },
    ]);
  });

  it("blocks a placement whose size is missing", () => {
    expect(failedIds(VALID_SAMPLE.replace("Format: Video | Size: 15s", "Format: Video"))).toEqual([
      "formats",
    ]);
  });

  it("uses a demo date before the sample flight starts", () => {
    expect(DEMO_DATE).toBe("2026-12-07");
  });
});

describe("guided form", () => {
  it("serializes the valid sample form to the exact brief text the parser and n8n consume", () => {
    expect(serializeBrief(VALID_FORM)).toBe(VALID_SAMPLE);
  });

  it("sends format, size and budget with explicit labels for each placement", () => {
    expect(serializeBrief(VALID_FORM)).toContain(
      "- Pre-roll video | Format: Video | Size: 15s | Budget: EUR 10,000 | Booked impressions: 250,000",
    );
    expect(parseBrief(serializeBrief(VALID_FORM)).placements[2]).toEqual({
      name: "Pre-roll video",
      format: "Video 15s",
      budget: 10000,
      impressions: 250000,
    });
  });

  it("offers only the sizes of the chosen format and never leaves the size blank", () => {
    expect(sizesFor("Display")).toEqual(["970x250", "300x250", "300x600", "728x90", "160x600", "320x50"]);
    expect(sizesFor("Native")).toEqual(["tile", "in-feed"]);
    expect(sizesFor("Video")).toEqual(["6s", "15s", "30s"]);
    expect(withFormat("Video")).toEqual({ format: "Video", size: "6s" });
    expect(addPlacement(VALID_FORM).placements[3]).toMatchObject({ format: "Display", size: "970x250" });
  });

  it("keeps booked impressions optional: blank is omitted and never blocks", () => {
    const blank = {
      ...VALID_FORM,
      placements: VALID_FORM.placements.map((row) => ({ ...row, impressions: "" })),
    };
    const text = serializeBrief(blank);
    expect(text).not.toContain("Booked impressions");
    expect(parseBrief(text).placements.map((row) => row.impressions)).toEqual([null, null, null]);
    expect(failedIds(text)).toEqual([]);
    expect(impressionsValue("1200.5")).toBeNull();
    expect(impressionsValue(" 600000 ")).toBe(600000);
  });

  it("gives the sample booked impressions that sum to the 1,200,000 in its KPI", () => {
    const total = parseBrief(VALID_SAMPLE).placements.reduce(
      (sum, row) => sum + (row.impressions ?? 0),
      0,
    );
    expect(total).toBe(1200000);
  });

  it("adds Additional notes only when notes are provided, on one line that cannot override fields", () => {
    expect(serializeBrief(VALID_FORM)).not.toContain("Additional notes:");
    const text = serializeBrief({
      ...VALID_FORM,
      notes: "Creative late\nFlight: 2020-01-01 to 2020-01-02",
    });
    expect(text).toContain("Additional notes: Creative late Flight: 2020-01-01 to 2020-01-02");
    expect(parseBrief(text).startDate).toBe("2026-12-10");
    expect(failedIds(text)).toEqual([]);
  });

  it("offers the agreed markets and sends a custom one only for Other", () => {
    expect(MARKETS).toEqual([
      "Nordics",
      "DACH",
      "UK & Ireland",
      "Benelux",
      "France",
      "Southern Europe",
      "North America",
      "APAC",
      "Other",
    ]);
    const market = (form: typeof VALID_FORM) => parseBrief(serializeBrief(form)).market;
    expect(market({ ...VALID_FORM, market: "UK & Ireland", marketOther: "Baltics" })).toBe(
      "UK & Ireland",
    );
    expect(market({ ...VALID_FORM, market: "Other", marketOther: " Baltics " })).toBe("Baltics");
    expect(market({ ...VALID_FORM, market: "Other", marketOther: "  " })).toBeNull();
    expect(marketMissing({ market: "Other", marketOther: "  " })).toBe(true);
    expect(marketMissing({ market: "Other", marketOther: "Baltics" })).toBe(false);
    expect(marketMissing({ market: "", marketOther: "" })).toBe(false);
    expect(marketMissing({ market: "Nordics", marketOther: "" })).toBe(false);
    const unset = { ...VALID_FORM, market: "" };
    expect(market(unset)).toBeNull();
    expect(failedIds(serializeBrief(unset))).toEqual([]);
  });

  it("shows allocation against the campaign budget", () => {
    expect(allocation(VALID_FORM)).toEqual({ budget: 48000, allocated: 48000, difference: 0 });
    const added = addPlacement(VALID_FORM);
    expect(added.placements).toHaveLength(4);
    const over = {
      ...added,
      placements: added.placements.map((row) => (row.id === 4 ? { ...row, budget: "2000" } : row)),
    };
    expect(allocation(over).difference).toBe(-2000);
    expect(
      failedIds(
        serializeBrief({
          ...over,
          placements: over.placements.map((row) => ({ ...row, name: row.name || "Extra" })),
        }),
      ),
    ).toEqual(["split"]);
  });

  it("keeps at least one placement row", () => {
    const one = removePlacement(removePlacement(VALID_FORM, 1), 2);
    expect(one.placements).toHaveLength(1);
    expect(removePlacement(one, 3).placements).toHaveLength(1);
  });
});

describe("demo reducer", () => {
  const run = (text: string) => {
    const brief = parseBrief(text);
    return { brief, checks: validateBrief(brief, { demoDate: DEMO_DATE }) };
  };

  it("starts with exactly one booking: Fjord & Field, pending review", () => {
    const initial = createInitialState();
    expect(initial.bookings).toHaveLength(1);
    expect(initial.activity).toHaveLength(1);
    const first = initial.bookings[0];
    expect(first?.brief.campaign).toBe("Winter Layers Launch");
    expect(first?.brief.client).toBe("Fjord & Field");
    expect(first?.status).toBe("pending");
  });

  it("queues a valid brief as pending", () => {
    const state = demoReducer(createInitialState(), { type: "queue", ...run(VALID_SAMPLE) });
    expect(state.bookings).toHaveLength(2);
    expect(state.bookings[0]).toMatchObject({ id: "BK-1042", status: "pending" });
    expect(state.activity[0]?.kind).toBe("queued");
  });

  it("never lets an invalid brief into the queue", () => {
    const invalid = run(INVALID_SAMPLE);
    expect(isValid(invalid.checks)).toBe(false);
    const queued = demoReducer(createInitialState(), { type: "queue", ...invalid });
    expect(queued.bookings).toHaveLength(1);
    const blocked = demoReducer(createInitialState(), { type: "blocked", ...invalid });
    expect(blocked.bookings).toHaveLength(1);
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
    expect(reset.activity).toHaveLength(1);
  });
});
