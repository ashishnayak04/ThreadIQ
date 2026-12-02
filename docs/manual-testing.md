# Local manual testing

Verified 2 December 2026 on the current Windows development machine. The built application runs at **http://localhost:3000/try-on**. Register an account at `/register` or use your existing account.

**Latest manual-test result:** photo generation is currently blocked. The user's submitted job reached the AI service and ended with a hosted quota/capacity error. A subsequent read-only Hugging Face runtime check found IDM-VTON running and the CatVTON fallback in `RUNTIME_ERROR` because its deployment cannot access a gated model. No `HF_TOKEN` is configured locally. An authenticated token may change available quota but does not guarantee capacity or repair the fallback deployment. No private media was resubmitted during diagnosis. Infrastructure readiness below must not be interpreted as successful current generation. Reliable generation testing requires an available inference provider; no GPU resources were purchased or providers silently substituted.

## What is ready

- Local production frontend, backend and AI service start and respond on ports 3000, 4000 and 8100.
- PostgreSQL is reachable; both migrations are applied.
- Registration, login, refresh-cookie rotation, protected endpoints, dashboard, try-on job history/quota, saved-look listing, closet/spec reads, spec persistence and temporary-account cleanup passed fresh local HTTP checks.
- Frontend/backend/shared builds and type checks, lint/format checks, AI-service mypy, 55 backend tests and 103 AI-service tests passed.
- The photo fitting-room and existing approved design are preserved. No browser visual or real-camera interaction check was performed in this readiness pass.

## Start again later

From the repository root in PowerShell:

```powershell
./scripts/start-local.ps1
node scripts/smoke-local.mjs
```

The starter uses existing builds, opens no terminal windows, waits for all three HTTP endpoints, and handles the desktop environment's invalid inherited `DEBUG=release` value for Python. It refuses occupied ports from untracked processes. Re-running the starter reuses its healthy tracked services. Logs and process records are local and ignored under `.tmp-browser/local-stack/`.

```powershell
./scripts/stop-local.ps1
./scripts/check-all.ps1
./scripts/start-local.ps1
```

Use that sequence after source changes. Stop/start was exercised, including the Windows virtualenv Python child process. The stop command checks process start times before stopping recorded processes; it does not stop PostgreSQL. Keep PostgreSQL running separately.

The HTTP smoke check creates and deletes its own temporary local account. It does not submit person images, invoke generation, call an LLM, publish a share or alter existing user accounts. Its local result is `.tmp-browser/local-stack/smoke.json`.

## Manual checklist

1. Open `/register`, register or sign in, and open `/try-on`.
2. Check garment selection/upload and category switching. Photo upload is the initial path; camera starts only after an explicit camera action.
3. If you choose to test photo generation, use only authorized images. The real `gradio_hf` adapter sends selected person/garment inputs to external Hugging Face Spaces; it does not require CUDA on your laptop. Generation remains subject to their queue/quota/availability. This readiness pass did not send media or validate a new generated result.
4. When a real result is available, test original/result comparison, download, save, navigation to saved looks and reload. Historical successful generation evidence is in `docs/audit/report.html`; it is not a fresh provider availability guarantee.
5. If using a camera, check permission denial/retry, capture and camera release on exit. These are manual checks for this pass.
6. Check the narrow/mobile layout and sign out/in again. No automatic public sharing should occur.

## Limits to expect

**The genuine live clothing-replacement mirror is not enabled or validated.** The separate CPU experiment is documented in [live-mirror-experiment.md](research/live-mirror-experiment.md). No GPU or person media was provided, and the synthetic CPU composition benchmark missed its latency target. Starting this application does not turn that experiment into a live provider.

The configured photo adapter is the real hosted adapter by default; `fake` remains available only for explicit test configuration and its output is labeled as a test in the existing UI. An unavailable real provider must surface its error, not silently switch to the test adapter. LLM features depend on configured Gemini credentials/model availability and were not invoked in this media-free readiness pass. Google OAuth still needs its separate real client configuration.
