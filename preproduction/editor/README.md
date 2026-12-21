# Isolated VDCrafts editor preview

This is a migration rehearsal, not a production app. The existing React editor is compiled separately from the Base44 application and mounted at /editor-preview/ on the isolated diagnostic Worker. The normal Base44 entry point, configuration and domain are unchanged.

- The only admitted accounts are the two fixed synthetic Supabase identities in editor-preview.mjs. Only private UUID projects whose titles start with `[PRÉPROD] ` are accessible; fixture and foreign projects are excluded. Updates require the existing exact transaction revision. Storage reads use the authenticated project/file endpoint.
- Login is directly to the pinned Supabase Auth service. The access token exists in memory only. Logout revokes the active session; re-login is necessary after expiration or reload.
- The ordinary editor's autosave, create, back, export, geometry and presentation code are reused. Sharing, AI, personal library and private raster uploads are explicitly disabled for this rehearsal. Project JSON/SVG/CSV imports must use synthetic material only. Private file migration and full account/billing/sharing parity are not claimed.
- To build, run `node preproduction/cloudflare-check/build-editor.mjs` from the repository root. The isolated Wrangler custom build runs the same command using locked dependencies. Output is ignored and not committed.
- Verification: sign in with a fictional account, create a blank project, add text and shapes, wait for the Saved indicator, go back, reopen, confirm preservation. Sign out. Confirm the other fictional account cannot see the first account's project. Do not copy real data into this environment.
