import { describe, expect, it, vi } from "vitest";

import { INVALID_SAMPLE, VALID_SAMPLE } from "@/features/campaign-ops/brief";
import { N8N_AUTH_HEADER, N8N_INTAKE_URL, forwardBrief } from "@/lib/n8n-intake.server";

const TOKEN = "test-token";
const fetchReturning = (status: number) =>
  vi.fn<typeof fetch>(async () => new Response("{}", { status }));

describe("n8n intake proxy", () => {
  it("forwards a valid brief to the webhook with the token header", async () => {
    const fetchImpl = fetchReturning(200);
    const result = await forwardBrief(VALID_SAMPLE, { token: TOKEN, fetchImpl });

    expect(result).toEqual({ ok: true });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(N8N_INTAKE_URL);
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get(N8N_AUTH_HEADER)).toBe(TOKEN);
    expect(JSON.parse(String(init?.body))).toMatchObject({
      synthetic: true,
      brief: { client: "Fjord & Field", campaign: "Winter Layers Launch" },
    });
  });

  it("never forwards a brief that fails validation", async () => {
    const fetchImpl = fetchReturning(200);
    const result = await forwardBrief(INVALID_SAMPLE, { token: TOKEN, fetchImpl });

    expect(result).toEqual({ ok: false, reason: "invalid" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("sends nothing when the token secret is missing", async () => {
    const fetchImpl = fetchReturning(200);
    const result = await forwardBrief(VALID_SAMPLE, { token: undefined, fetchImpl });

    expect(result).toEqual({ ok: false, reason: "not_configured" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("returns a safe result without the token when the webhook refuses or fails", async () => {
    const refused = await forwardBrief(VALID_SAMPLE, { token: TOKEN, fetchImpl: fetchReturning(403) });
    const down = await forwardBrief(VALID_SAMPLE, {
      token: TOKEN,
      fetchImpl: vi.fn<typeof fetch>(async () => {
        throw new Error(`boom ${TOKEN}`);
      }),
    });

    expect(refused).toEqual({ ok: false, reason: "rejected" });
    expect(down).toEqual({ ok: false, reason: "unreachable" });
    expect(JSON.stringify([refused, down])).not.toContain(TOKEN);
  });
});
