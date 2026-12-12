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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- The home page is an iframe of `public/rolimons-reference.html`; its script fetches leaderboard data in the browser on every load from the GitHub raw URL of `public/leaderboard.json` (never hardcode or rely on the deployed copy: a GitHub Action rewrites that file every 30 min). Any new external host the page loads from must be added to the CSP `<meta>` in that file, or the fetch is blocked and it silently falls back to the embedded snapshot.
- Rank is always the global RAP-desc rank, independent of the current sort/filter (logic in `src/hooks/use-leaderboard.ts`).
- Table view state (q, page, size, sort, dir) lives in the URL search params.
- `/player/$id` is an iframe of `public/profile.html`, which has its own CSP `<meta>` (same rule as above). rodix.lol sends no CORS headers and same-origin-only images, so that page reads its API and images only through the allowlisted relay `src/routes/api/rodix/$.ts`; a new rodix.lol path must be added to that allowlist.
