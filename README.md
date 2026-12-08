# Campaign Ops Agent

Build a recruiter-ready interactive web app called Campaign Ops Agent. This is an independently built portfolio learning prototype inspired by common ad operations patterns. All brands, campaigns, budget, dates and results are synthetic. Do not mention any employer or claim business use/deployment.

MVP flow: brief intake → field extraction → deterministic validation → booking review → human approval. The existing n8n workflow is being built separately and is not yet verified. Make this UI an honest front-end simulation: all workflow actions run client-side with sample data. Do not call a backend, add Supabase, store secrets, or imply n8n/Google Sheets are connected. Show an integration card “n8n + Google Sheets · connection in progress”.

Design for a recruiter to understand the product in 30 seconds. Professional polished desktop-first ad operations console: deep navy text, light neutral panels, restrained mint/teal accent, crisp type, compact layout, subtle borders, careful spacing, minimal copy. Lucide icons, subtle motion, keyboard accessibility and responsive narrow screens. No generic landing page, emoji, oversized marketing copy, fake live data or dense paragraphs.

Main dashboard: left sidebar navigation Overview, Brief intake, Booking queue, Activity; top bar with Demo mode and demo date; small KPI cards; four-step workflow progress visualization; queue table with synthetic Fjord & Field campaign as Pending review; row opens detail drawer with campaign facts, placements, extracted fields, validation checks and synthetic-data label. Approve/Reject actions update local state and activity feed; reject accepts optional review note; include reset demo control.

Brief intake: short synthetic brief textbox prefilled with Fjord & Field. Run demo workflow shows sequential progress states then parses and validates; valid case creates local PENDING row. Add an intentionally invalid sample (end before start, unsupported format) so clear validation issues appear and invalid items do not enter queue. Include a Try the demo start state.

Use realistic interactions and concise status transitions. Every screen should state Synthetic data and Demo simulation; integration connection is in progress. Build the working UI now and provide the preview when complete.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://campaign-ops-agent.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/9f861115-ffe8-41ef-bb6d-83059b8c8836).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
