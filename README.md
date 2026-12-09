# Campaign Ops Agent

An independently built portfolio learning prototype inspired by common advertising operations patterns. It turns a synthetic campaign brief into validated booking fields, sends valid briefs through a secure server-side n8n proxy, and keeps a human approval step explicit.

- **Live app:** https://campaign-ops-agent.lovable.app
- **Workflow repository:** https://github.com/harshpatil01/campaign-ops-agent-mvp

All brands, campaigns, budgets, dates, and results are synthetic. No employer or client data is used, no business deployment is claimed, and nothing launches a campaign on a real advertising platform.

## Product flow

1. **Brief intake:** fill in the guided form (prefilled with the valid Fjord & Field sample) or switch to **Paste a brief**, which also loads an intentionally invalid sample. The form is sent as the same labeled brief text.
2. **Field extraction:** parse the brief's client, campaign, flight dates, budget, and placements with deterministic rules.
3. **Validation:** check required fields, dates, lead time, budget, formats, and placement splits. Invalid briefs are blocked and never queued.
4. **Delivery and review:** a valid brief is sent to n8n for a Google Sheets append to the owner's private review sheet. After an accepted submission, the UI shows a public proof link to a static synthetic booking example (not the visitor's submitted row); live submissions remain in the private owner sheet.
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

For the deployed app, add that secret in **Lovable Project Settings → Secrets**, then publish so the live app receives the update. For local development, provide the same environment variable to the dev server. Do not commit credentials, webhook tokens, API keys, or spreadsheet IDs.

## Limitations

- Brief parsing is deterministic and expects the sample's structured `Field: value` and placement format; it is not an AI parser.
- Queue, activity, and local approval decisions are not persisted.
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
