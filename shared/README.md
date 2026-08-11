# @threadiq/shared

Shared contracts for the ThreadIQ platform — the single source of truth for the
API response envelope, error codes, and domain types used by the backend and the
frontend.

## Contents

- `src/envelope.ts` — the `{ success, data }` / `{ success, error }` envelope,
  pagination metadata, and paginated-data wrapper.
- `src/errors.ts` — the canonical set of `ErrorCode`s the API emits.
- `src/domain.ts` — wire-level domain types (`SafeUser`, `StyleProfile`,
  `ChatSession`, `ChatMessage`, `Recommendation`, `SavedLook`, dashboard
  payloads, and auth/session payloads).

## Usage

The package is ESM + TypeScript. Build it to emit `dist/`, then import:

```ts
import type { ApiSuccessResponse, SafeUser } from "@threadiq/shared";
```

Both `backend/` and `frontend/` currently mirror these types locally; when wiring
up a workspace build, point them at this package so the contract stays in one
place.

## Build / check

```bash
npm run build      # emits dist/ via tsc
npm run typecheck  # type-only check (no emit)
```
