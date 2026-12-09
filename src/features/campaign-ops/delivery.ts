// Client-safe result of handing a brief to the n8n intake workflow.
// Deliberately carries no provider response, URL or credential detail.

export type DeliveryFailure =
  | "consent_required"
  | "not_configured"
  | "invalid"
  | "rejected"
  | "unreachable";

// publicLog is true only when the workflow's own response confirms the public append;
// submissionId is the workflow's ID for this submission, or null when it returned none.
export interface DeliveryAccepted {
  ok: true;
  submissionId: string | null;
  publicLog: boolean;
}

export type DeliveryResult = DeliveryAccepted | { ok: false; reason: DeliveryFailure };

export const PUBLIC_LOG_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRdP2dMOjvN_sy0PjnTJLfGGOKOU8rGvHQ0zohODIT5nLy-YiyrfcTrOYLXxDOpaxXhOisCHQY2ROiV/pubhtml?gid=0&single=true";

export const MAX_BRIEF_LENGTH = 4000;

export const DELIVERY_MESSAGE: Record<DeliveryFailure, string> = {
  consent_required: "Public demo log consent is required, so the brief was not sent.",
  not_configured: "The n8n connection is not set up yet: its access token has not been saved.",
  invalid: "The server's rule check did not pass this brief, so it was not sent.",
  rejected: "The n8n workflow did not accept the brief.",
  unreachable: "The n8n workflow could not be reached. Try again in a moment.",
};
