<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Domain logic (brief parsing, validation rules, demo reducer) lives in `src/features/campaign-ops/` as pure functions; UI in `src/components/ops/`. Why: rules stay unit-testable in `src/test/`.
- Queue, review and activity state is in-memory in `DemoProvider` (mounted in `__root.tsx`); no storage. Why: review stays an explicit client-side simulation.
- Keep campaign data in memory. Never add a submission endpoint, webhook URL, spreadsheet link, credential or integration call to the public application. The owner operates n8n separately.
- No `Math.random`/`Date.now` in demo data: IDs and timestamps come from the reducer's counters and the fixed `DEMO_DATE`. Why: SSR-safe and deterministic.
- Status and accent colors use the tokens in `src/styles.css` (`brand*`, `warning*`, `danger-soft`). Why: one palette.
- Visual style is a ticket queue / shared inbox: neutral greys, one helpdesk blue, Inter, 4–6px radii, no gradients, illustrations or drop shadows (overrides at the end of `src/styles.css`).
- Root tokens are the dark ink theme; light surfaces add the `paper` class (in `src/styles.css`), which rescopes the same tokens. Why: no per-component light/dark colour classes.
- Workflow motion uses the `signal-sweep`, `node-react` and `approval-pulse` utilities, which only animate under `prefers-reduced-motion: no-preference`. Why: one place to keep motion accessible.
- The guided intake form (`brief-form.ts`) never talks to the server in its own shape: `serializeBrief` turns it into the labeled brief text that `parseBrief` and the n8n workflow read, and its Ad format and Size dropdowns come from `FORMAT_FAMILIES` and `sizesFor`. Placement lines carry explicit `Format:`, `Size:`, `Budget:` and optional `Booked impressions:` labels; `parseBrief` keeps accepting the older unlabeled placement line for pasted briefs. Why: one webhook contract and one source of validation rules.
- Keep sample playback isolated from the queue. Exercise valid, blocked, replay and reset paths with network calls mocked and asserted absent.
