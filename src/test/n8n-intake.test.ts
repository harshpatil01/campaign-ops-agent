import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { INVALID_SAMPLE, VALID_SAMPLE } from "@/features/campaign-ops/brief";
import { N8N_AUTH_HEADER, N8N_INTAKE_URL, forwardBrief } from "@/lib/n8n-intake.server";

const TOKEN = "test-token";
const fetchReturning = (status: number) =>
  vi.fn<typeof fetch>(async () => new Response("{}", { status }));

describe("n8n intake proxy", () => {
  beforeEach(() => vi.stubEnv("N8N_INTAKE_URL", undefined));
  afterEach(() => vi.unstubAllEnvs());

  it("forwards a valid brief to the webhook with the token header", async () => {
    const fetchImpl = fetchReturning(200);
    const result = await forwardBrief(VALID_SAMPLE, { token: TOKEN, publicLogConsent: true, fetchImpl });

    expect(result).toEqual({ ok: true, submissionId: null, publicLog: false });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe("https://harshpatil01.app.n8n.cloud/webhook/campaign-ops-intake");
    expect(url).toBe(N8N_INTAKE_URL);
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get(N8N_AUTH_HEADER)).toBe(TOKEN);
    expect(JSON.parse(String(init?.body))).toMatchObject({
      synthetic: true,
      publicLogConsent: true,
      brief: { client: "Fjord & Field", campaign: "Winter Layers Launch" },
    });
  });

  it("uses the server-configured local endpoint without returning it", async () => {
    const endpoint = "http://localhost:5678/webhook/campaign-ops-intake";
    vi.stubEnv("N8N_INTAKE_URL", endpoint);
    const fetchImpl = fetchReturning(200);
    const result = await forwardBrief(VALID_SAMPLE, { token: TOKEN, publicLogConsent: true, fetchImpl });

    expect(fetchImpl.mock.calls[0]?.[0]).toBe(endpoint);
    expect(result).toEqual({ ok: true, submissionId: null, publicLog: false });
    expect(JSON.stringify(result)).not.toContain(endpoint);
  });

  it("keeps the cloud default when the endpoint setting is blank", async () => {
    vi.stubEnv("N8N_INTAKE_URL", "  ");
    const fetchImpl = fetchReturning(200);
    await forwardBrief(VALID_SAMPLE, { token: TOKEN, publicLogConsent: true, fetchImpl });

    expect(fetchImpl.mock.calls[0]?.[0]).toBe("https://harshpatil01.app.n8n.cloud/webhook/campaign-ops-intake");
  });

  it("never forwards a brief that fails validation", async () => {
    const fetchImpl = fetchReturning(200);
    const result = await forwardBrief(INVALID_SAMPLE, { token: TOKEN, publicLogConsent: true, fetchImpl });

    expect(result).toEqual({ ok: false, reason: "invalid" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("sends nothing when the token secret is missing", async () => {
    const fetchImpl = fetchReturning(200);
    const result = await forwardBrief(VALID_SAMPLE, { token: undefined, publicLogConsent: true, fetchImpl });

    expect(result).toEqual({ ok: false, reason: "not_configured" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("returns a safe result without the token when the webhook refuses or fails", async () => {
    const refused = await forwardBrief(VALID_SAMPLE, { token: TOKEN, publicLogConsent: true, fetchImpl: fetchReturning(403) });
    const down = await forwardBrief(VALID_SAMPLE, {
      token: TOKEN,
      publicLogConsent: true,
      fetchImpl: vi.fn<typeof fetch>(async () => {
        throw new Error(`boom ${TOKEN}`);
      }),
    });

    expect(refused).toEqual({ ok: false, reason: "rejected" });
    expect(down).toEqual({ ok: false, reason: "unreachable" });
    expect(JSON.stringify([refused, down])).not.toContain(TOKEN);
  });

  it("sends nothing without public demo log consent", async () => {
    const fetchImpl = fetchReturning(200);
    const result = await forwardBrief(VALID_SAMPLE, { token: TOKEN, publicLogConsent: false, fetchImpl });

    expect(result).toEqual({ ok: false, reason: "consent_required" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("claims the public log only when the workflow response confirms it", async () => {
    const reply = (body: unknown) =>
      forwardBrief(VALID_SAMPLE, {
        token: TOKEN,
        publicLogConsent: true,
        fetchImpl: vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status: 200 })),
      });

    expect(await reply({ submission_id: "SUB-0007", publicLogAppended: true })).toEqual({
      ok: true,
      submissionId: "SUB-0007",
      publicLog: true,
    });
    expect(await reply({ submission_id: "SUB-0008", publicLogAppended: "true" })).toEqual({
      ok: true,
      submissionId: "SUB-0008",
      publicLog: false,
    });
    // The camelCase spelling is not part of the workflow's contract.
    expect(await reply({ submissionId: "SUB-0009", publicLogAppended: true })).toEqual({
      ok: true,
      submissionId: null,
      publicLog: true,
    });
    expect(await reply({ submission_id: "<b>https://private.example/edit</b>" })).toEqual({
      ok: true,
      submissionId: null,
      publicLog: false,
    });
  });
});
