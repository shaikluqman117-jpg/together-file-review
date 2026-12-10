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

- Keep voice-language options and browser recognition locales in `src/lib/voice-languages.ts`; Hinglish needs a distinct choice mapped to a supported browser locale.
- Keep one BusinessProvider around the single-page experience; it owns identity transitions, confirmed account records and cache teardown so existing workflows share consistent data.
- Financial writes use owner-verified, business-row-locked database functions rather than direct table writes; this makes entries, stock movements, invoices and audit records atomic and serializes duplicate requests.
- Give authenticated callers read-only table grants and owner-scoped RLS; authenticated SECURITY DEFINER functions are intentional and must verify auth.uid(), fix search_path and forbid anonymous execution.
- Import current legacy stock once without replaying historical entries, retain original browser records, and bind the successful device import to its account so another account cannot reimport them.
- Keep demo entries in memory, separate from financial records; production records and invoice counters must never depend on localStorage.
- Keep live financial regression tests outside routes and run them with temporary authenticated test credentials only; do not persist credentials in project files.
