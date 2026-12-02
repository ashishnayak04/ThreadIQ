# ThreadIQ Scripts

Dev/ops helpers for running and verifying the full stack.

| Script | Purpose |
|--------|---------|
| `check-all.ps1` | Run every verification gate across the repo (backend, AI service, frontend, shared). |
| `dev-up.ps1` | Install dependencies and start all three services (AI service, backend, frontend) in separate windows. |
| `start-local.ps1` | Start the built app in the background, write local logs and wait for all HTTP health checks. |
| `stop-local.ps1` | Stop only the processes tracked by `start-local.ps1`. |
| `smoke-local.mjs` | Check local HTTP routes, registration/login/refresh, database persistence and cleanup without model calls or media. Run with `node scripts/smoke-local.mjs`. |

Scripts target PowerShell on Windows (the primary dev environment). They assume
a local PostgreSQL instance is reachable and that `backend/.env`,
`ai-service/.env`, and (optionally) `frontend/.env` exist — copy the
`.env.example` files to `.env` first.

Stop the running backend and frontend before `./scripts/check-all.ps1`.
On Windows, Prisma cannot replace its query-engine DLL while a backend process
has it loaded. The verification script uses the AI service virtual environment
when present and stops on the first failing command.

For manual testing after a successful build, run `./scripts/start-local.ps1`, then open
`http://localhost:3000/try-on`. Logs are under `.tmp-browser/local-stack/` (ignored by Git).
Run `./scripts/stop-local.ps1` before rebuilding. PostgreSQL must already be running.
This starts the existing photo application; the live-replacement experiment remains separate.
