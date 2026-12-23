# Campaign Ops Agent

**Campaign Intake & Booking Automation**

A personal, AI-assisted advertising operations prototype. Check a brief for missing instructions, draft a follow-up email and prepare a placement sheet for human review. The public demo simulates the steps before a booking is approved.

- **Live app:** https://campaign-ops-agent.lovable.app

All included examples use synthetic data. No employer or client data is used, no business deployment is claimed, and nothing launches a campaign on a real advertising platform.

## What should hold up a booking?

Open the sample brief and check the dates, creative duration and placement totals. A €1,000 allocation gap should prompt a clarification before anyone approves the booking. The draft email is available for human review.

[![Campaign Ops Agent booking desk with a fictional incoming brief](https://harshpatil01.github.io/harshpatil01/views/ops.jpg)](https://campaign-ops-agent.lovable.app)

## Try the workspace

- **Check a brief** (`/?workspace=check`). Choose **Try incomplete brief** to see a reversed flight, an unsupported video duration and a €1,000 allocation gap. Edit the clarification email before copying it. The app never sends email.
- **Prepare a booking** (`/?workspace=prepare`). Enter one campaign using the guided form. Check the suggested campaign name, review creative requirements and download a draft CSV with one row per placement. CPM is the placement budget divided by booked impressions, multiplied by 1,000.
- **Explore automation** (`/intake#sample`). Walk through a fictional submission offline. Change a placement amount and replay to see a blocked booking.

For pasted briefs, start with **Try valid brief** and edit the labelled lines. Use ISO dates, a three-letter budget currency and a line per placement, such as `- Homepage | Display 300x250 | EUR 7,000 | Booked impressions: 700000`. Impressions are optional. The checker uses explicit rules and the browser's local date. Unrecognised lines require review. Free-form prose, KPI feasibility and creative compliance need human judgement.

Private reviews stay in page memory. The app does not send their contents to n8n, a language model or a spreadsheet. Editing inputs resets the review. Clearing the workspace does not erase copied text or downloaded files. Use fictional or redacted examples.

## Public demo and private automation

The public site processes briefs in the browser. The intake walkthrough uses a fixed sample date. It extracts fields, checks the flight, formats and budgets, and simulates handoff for review. The queue contains a separate fictional booking. Approve or reject it to see the activity feed change. Refresh to reset.

The owner runs an independent n8n workflow privately. The public app has no submission handler, workflow credentials in its code, public spreadsheet link or connection to the owner's machine. No tunnel is needed. A successful simulation says nothing about the health of that separate workflow.

## How to run

Install Bun, clone this repository and run the following from the project root. No automation secrets are required.

```sh
bun install
bun run dev
```

Run `bun run test` and `bun run build` for verification. The intake test checks that playing, editing, blocking and resetting the sample never call fetch.

## Project structure

- `src/routes/` contains the overview, intake, queue and activity pages.
- `src/features/campaign-ops/` holds TypeScript parsing, validation and in-memory demo state.
- `src/components/ops/` contains React forms, the walkthrough and review controls.
- `src/test/` covers the rules and interactions with Vitest.

## What I learned

Separating validation from delivery makes it possible to practise campaign handoffs without sending visitor data to an external workflow. Review decisions remain illustrative and never approve a real booking.
