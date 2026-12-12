import { DEMO_DATE, isValid, parseBrief, validateBrief } from "@/features/campaign-ops/brief";
import type { DeliveryResult } from "@/features/campaign-ops/delivery";

export const N8N_INTAKE_URL = "https://harshpatil01.app.n8n.cloud/webhook/campaign-ops-intake";
export const N8N_AUTH_HEADER = "x-campaign-ops-token";
export const N8N_TOKEN_SECRET = "N8N_CAMPAIGN_OPS_TOKEN";
const TIMEOUT_MS = 15_000;

interface ForwardOptions {
  token: string | undefined;
  publicLogConsent: boolean;
  fetchImpl?: typeof fetch;
}

// Rule: only briefs that pass every check on the server are forwarded, and the token
// never leaves this module: it is not logged and not part of the returned result.
// Rule: the public log is only claimed when the workflow's response says so
// (`publicLogAppended: true`), and only a short plain ID is passed on to the browser.
const SUBMISSION_ID = /^[A-Za-z0-9._-]{1,64}$/;

async function readAccepted(response: Response): Promise<DeliveryResult> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const first: unknown = Array.isArray(body) ? body[0] : body;
  const data = typeof first === "object" && first !== null ? (first as Record<string, unknown>) : {};
  const id = data["submission_id"];
  return {
    ok: true,
    submissionId: typeof id === "string" && SUBMISSION_ID.test(id.trim()) ? id.trim() : null,
    publicLog: data["publicLogAppended"] === true,
  };
}

// Rule: nothing is forwarded without the visitor's public demo log consent.
export async function forwardBrief(text: string, options: ForwardOptions): Promise<DeliveryResult> {
  const brief = parseBrief(text);
  if (!isValid(validateBrief(brief, { demoDate: DEMO_DATE }))) {
    return { ok: false, reason: "invalid" };
  }
  if (!options.publicLogConsent) {
    return { ok: false, reason: "consent_required" };
  }
  if (!options.token) {
    console.error(`n8n intake: secret ${N8N_TOKEN_SECRET} is not set`);
    return { ok: false, reason: "not_configured" };
  }

  const send = options.fetchImpl ?? fetch;
  try {
    const endpoint = process.env["N8N_INTAKE_URL"]?.trim() || N8N_INTAKE_URL;
    const response = await send(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", [N8N_AUTH_HEADER]: options.token },
      body: JSON.stringify({
        source: "campaign-ops-agent",
        synthetic: true,
        demoDate: DEMO_DATE,
        publicLogConsent: true,
        briefText: text,
        brief,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`n8n intake: webhook responded with status ${response.status}`);
      return { ok: false, reason: "rejected" };
    }
    return await readAccepted(response);
  } catch (error) {
    console.error(`n8n intake: request failed (${error instanceof Error ? error.name : "unknown"})`);
    return { ok: false, reason: "unreachable" };
  }
}
