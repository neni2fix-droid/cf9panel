# NENIFIX CF9 Panel

Cloudflare control-centre dashboard running as a Cloudflare Worker (`cf9panel-dashboard`), protected by Cloudflare Access.

This is the Phase 1 code from the `phase1` branch (Access JWT check in the Worker, a read-only allowlisted Cloudflare API client, collector hardening, and dashboard UI states). It is deployed to staging only. Production runs the XSS-hotfix version.

Start with [HANDOFF_FOR_CODEX.md](HANDOFF_FOR_CODEX.md), then [STAGING_REPORT.md](STAGING_REPORT.md).

- Run tests with `npm test` (Node 20+).
- There are no secrets in this repo. The Worker reads `CF_API_TOKEN` from an encrypted Worker secret.
