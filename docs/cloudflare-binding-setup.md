# Cloudflare bootstrap – 2026-12-10

The operator created the KV namespace `politstreamradar-feed` and D1 database `politstreamradar-state`. Their resource identifiers are in the active `wrangler.jsonc`; no credentials are stored in Git.

This configuration intentionally disables workers.dev, preview URLs, custom routes, Cron, WebSub, discovery and RELEASE_APPROVED. Normal HTTP requests are routed through the Worker release gate; explicit manual test endpoints additionally require a verified Access JWT and same-origin POST. The initial static-only deployment must be replaced with this gated Worker before any public access is enabled. Do not merge any automatically generated static-only configuration over it.

After reconnecting the existing Cloudflare Git integration, verify the next native Cloudflare build uses the current main commit and the Wrangler configuration. Confirm `FEED_KV`, `STATE_DB`, and static assets, no public routes, no Cron. If the build does not appear, troubleshoot the repository-specific Git connection rather than adding runners or removing shared app permissions.

Operator confirmed migrations 0001–0005, runtime credentials and successful protected individual YouTube/Twitch connection tests on 2026-12-10. Still required: combined protected test, full registry audit, browser and CPU tests, quota review, protected website preview and explicit release approval. No paid upgrade or public release authorized.
