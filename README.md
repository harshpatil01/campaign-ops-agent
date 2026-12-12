# Campaign Ops Agent

An independently built portfolio learning prototype inspired by common advertising operations patterns. It turns a synthetic campaign brief into validated booking fields, sends valid briefs through a secure server-side n8n proxy, and keeps a human approval step explicit.

- **Live app:** https://campaign-ops-agent.lovable.app
- **Workflow repository:** https://github.com/harshpatil01/campaign-ops-agent-mvp

All brands, campaigns, budgets, dates, and results are synthetic. No employer or client data is used, no business deployment is claimed, and nothing launches a campaign on a real advertising platform.

## Product flow

**No-cost sample path:** in Brief intake, choose **Explore sample** to inspect or edit the same structured campaign form and field choices as Live workflow, prefilled with the fictional Fjord & Field values (the existing sample has no additional notes). Submit the sample form to play the offline walkthrough: extraction → validation → booking prepared → simulated owner review pending. Validation failures stop locally before booking preparation. The KPI remains visible, and **Replay walkthrough** restarts it. This path makes no n8n request, writes to neither sheet, assigns no submission ID, and shows no public-log link. It does not create a booking or request real review. **Live workflow** remains the default and keeps the consent-based submission flow below.

1. **Brief intake:** fill in the guided form (prefilled with the valid Fjord & Field sample) or switch to **Paste a brief**, which also loads an intentionally invalid sample. The form is sent as the same labeled brief text.
2. **Field extraction:** parse the brief's client, campaign, flight dates, budget, and placements with deterministic rules.
3. **Validation:** check required fields, dates, lead time, budget, formats, and placement splits. Invalid briefs are blocked and never queued.
4. **Delivery and public demo log:** before running, the visitor must tick a consent box confirming the brief is fictional and that accepted booking details will be visible in the public demo log. The server refuses to forward a brief without that consent. A valid brief is sent to n8n with `publicLogConsent: true`. The app shows **Added to the public demo log**, the submission ID, and an **Open public campaign log** link only when the workflow's response confirms the public append; otherwise it shows a plain accepted message. Blocked, failed, or unreachable submissions are never shown as logged. Review stays in the owner's private sheet, which is not linked or exposed.
5. **Human approval:** the app demonstrates local approve/reject interactions, review notes, and an activity feed. Actual approval remains manual in Google Sheets; sheet decisions are not synced back to the app.

The interface labels the experience as **Demo simulation** with **Synthetic data**. Queue, review, and activity state are in memory and reset on reload or with **Reset demo**.

## Verified synthetic integration run

On **9 Dec 2026**, a valid synthetic brief produced local booking **BK-1042** for human review. **n8n execution #12** completed successfully through the **Create Pending Booking Row** Google Sheets append node.

This records one verified test only. The app does not provide ongoing integration health monitoring, and this run does not imply automated or synchronized approval.

## Stack

- React 19 and TypeScript
- TanStack Start and TanStack Router, including server functions
- Vite, Tailwind CSS v4, and Lucide icons
- Zod for server-function input validation
- n8n and Google Sheets for the external intake workflow
- Vitest and Testing Library for focused tests

## Architecture and credentials

The browser calls a TanStack server function that validates the brief again before forwarding it to n8n. The webhook authentication token is read only from the server-side `N8N_CAMPAIGN_OPS_TOKEN` secret. It is never returned to the browser or included in client-visible configuration.

The webhook endpoint is read on the server from `N8N_INTAKE_URL`. When unset or blank, it defaults to the existing Cloud production webhook, `https://harshpatil01.app.n8n.cloud/webhook/campaign-ops-intake`. Leave this setting unset for the published Lovable app to preserve its current setup. Neither the endpoint setting nor the token is exposed to browser code; do not use a `VITE_` prefix for either variable.

For the deployed app, add that secret in **Lovable Project Settings → Secrets**, then publish so the live app receives the update. For local development, provide the same environment variable to the dev server. Do not commit credentials, webhook tokens, API keys, or spreadsheet IDs.

### Workflow response the app reads

The app reads two optional fields from the n8n webhook's JSON response and nothing else: `submission_id` (a short string of letters, digits, `.`, `_` or `-`) and `publicLogAppended` (`true` only when the public log row was written). The public log is a cumulative, published, read-only sheet of opted-in synthetic submissions.

## Limitations

- Brief parsing is deterministic and expects the sample's structured `Field: value` and placement format; it is not an AI parser.
- Each guided placement is sent as `- Name | Format: Display | Size: 970x250 | Budget: EUR 24,000 | Booked impressions: 600,000`. Format, size and budget are required; booked impressions are optional and left out when blank. Pasted briefs may still use the older `- Name | Display 970x250 | EUR 24,000` line.
- Queue, activity, and local approval decisions are not persisted.
- The public demo log entry depends on the n8n workflow's public-append step; the app only reports what the workflow's response confirms.
- Google Sheets approval is manual and is not synchronized with the browser demo.
- The verified run covers the intake-to-Sheets-append path only, without continuous health checks.
- There is no real ad-platform booking, launch, reporting, or performance data.

## What I learned

- How to separate deterministic extraction and validation from an external automation workflow.
- How to keep webhook credentials behind a server-side boundary while returning safe UI results.
- How to make failure states explicit so invalid or undelivered briefs do not silently enter a queue.
- How to prototype human review honestly without implying that local demo actions update external systems.

## Run locally

Clone this repository, then install dependencies and start the development server:

```sh
bun install
bun run dev
```

Other available commands:

```sh
bun run build
bun run test
bun run lint
```

Set `N8N_CAMPAIGN_OPS_TOKEN` in the environment before testing delivery locally. Without it, the app returns an honest not-configured result and does not forward the brief.

### Local self-hosted n8n

Run both the local app and your local n8n instance on your computer. Start the app with these server-only environment settings (the token below is a placeholder; replace it locally with the token your existing webhook expects):

```sh
N8N_INTAKE_URL=http://localhost:5678/webhook/campaign-ops-intake \
N8N_CAMPAIGN_OPS_TOKEN=replace-with-your-local-webhook-token \
bun run dev
```

Restart the local app after changing these settings. The production webhook must be active in your local n8n instance and accept the existing `x-campaign-ops-token` header and payload. This configuration does not create or modify an n8n workflow or its Sheets destinations; submitting through Live workflow still runs whichever workflow you configure.

The published Lovable app cannot reach your computer's `localhost`; this example is only for a locally running copy of the app. Keep the published app on the Cloud default. Explore sample remains entirely offline regardless of this setting.

## Project structure

```text
src/
├── components/ops/          # Console, queue, workflow, review, and status UI
├── features/campaign-ops/   # Pure brief rules plus in-memory demo state
├── lib/                     # Server function and server-only n8n forwarding
├── routes/                  # Overview, intake, queue, and activity routes
├── test/                    # Domain, routing, and mocked delivery tests
└── styles.css               # Design tokens, light panels, and accessible motion
```

Built with [Lovable](https://lovable.dev). Licensed under the [MIT License](LICENSE).
