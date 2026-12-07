import { DEMO_DATE, isValid, parseBrief, validateBrief } from "@/features/campaign-ops/brief";
import type { DeliveryResult } from "@/features/campaign-ops/delivery";

export const N8N_INTAKE_URL = "https://harshpatil01.app.n8n.cloud/webhook/campaign-ops-intake";
export const N8N_AUTH_HEADER = "x-campaign-ops-token";
export const N8N_TOKEN_SECRET = "N8N_CAMPAIGN_OPS_TOKEN";
const TIMEOUT_MS = 15_000;

interface ForwardOptions {
  token: string | undefined;
  fetchImpl?: typeof fetch;
}

// Rule: only briefs that pass every check on the server are forwarded, and the token
// never leaves this module: it is not logged and not part of the returned result.
export async function forwardBrief(text: string, options: ForwardOptions): Promise<DeliveryResult> {
  const brief = parseBrief(text);
  if (!isValid(validateBrief(brief, { demoDate: DEMO_DATE }))) {
    return { ok: false, reason: "invalid" };
  }
  if (!options.token) {
    console.error(`n8n intake: secret ${N8N_TOKEN_SECRET} is not set`);
    return { ok: false, reason: "not_configured" };
  }

  const send = options.fetchImpl ?? fetch;
  try {
    const response = await send(N8N_INTAKE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", [N8N_AUTH_HEADER]: options.token },
      body: JSON.stringify({
        source: "campaign-ops-agent",
        synthetic: true,
        demoDate: DEMO_DATE,
        briefText: text,
        brief,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`n8n intake: webhook responded with status ${response.status}`);
      return { ok: false, reason: "rejected" };
    }
    return { ok: true };
  } catch (error) {
    console.error(`n8n intake: request failed (${error instanceof Error ? error.name : "unknown"})`);
    return { ok: false, reason: "unreachable" };
  }
}
