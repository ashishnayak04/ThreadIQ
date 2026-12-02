# ThreadIQ Scripts

Dev/ops helpers for running and verifying the full stack.

| Script | Purpose |
|--------|---------|
| `check-all.ps1` | Run every verification gate across the repo (backend, AI service, frontend, shared). |
| `dev-up.ps1` | Install dependencies and start all three services (AI service, backend, frontend) in separate windows. |

Scripts target PowerShell on Windows (the primary dev environment). They assume
a local PostgreSQL instance is reachable and that `backend/.env`,
`ai-service/.env`, and (optionally) `frontend/.env` exist — copy the
`.env.example` files to `.env` first.

Stop the running backend and frontend before `./scripts/check-all.ps1`.
On Windows, Prisma cannot replace its query-engine DLL while a backend process
has it loaded. The verification script uses the AI service virtual environment
when present and stops on the first failing command.
