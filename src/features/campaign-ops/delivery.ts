// Client-safe result of handing a brief to the n8n intake workflow.
// Deliberately carries no provider response, URL or credential detail.

export type DeliveryFailure = "not_configured" | "invalid" | "rejected" | "unreachable";

export type DeliveryResult = { ok: true } | { ok: false; reason: DeliveryFailure };

export const MAX_BRIEF_LENGTH = 4000;

export const DELIVERY_MESSAGE: Record<DeliveryFailure, string> = {
  not_configured: "The n8n connection is not set up yet: its access token has not been saved.",
  invalid: "The server's rule check did not pass this brief, so it was not sent.",
  rejected: "The n8n workflow did not accept the brief.",
  unreachable: "The n8n workflow could not be reached. Try again in a moment.",
};
