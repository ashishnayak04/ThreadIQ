# ThreadIQ

Local manual testing: [startup, verified checks and current limits](docs/manual-testing.md). After building, run `./scripts/start-local.ps1` and open `http://localhost:3000/try-on`.

The [browser try-on and Ask ThreadIQ report](docs/research/browser-try-on-mvp.md) covers setup, measured camera and compositor performance, and current limits.

### AI-Powered Personal Fashion Intelligence Platform

An AI-powered virtual fashion stylist that understands a user's preferences, occasions, budget, and conversation history to deliver personalized styling recommendations.

> **Implementation status:** the **backend (Node.js/Express/Prisma)**, the **AI service (Python/FastAPI)**, and the **frontend (Next.js)** are fully implemented and verified — backend: 34 unit tests, a 38-check end-to-end smoke suite against real PostgreSQL, and passing lint/typecheck/build; AI service: 74 unit/integration tests with passing lint/format/typecheck; frontend: passing lint and production build. A `shared/` contracts package and `scripts/` dev helpers are also included. See [Status](#status).

---

## Table of Contents

1. [What is ThreadIQ](#what-is-threadiq)
2. [Repository Layout](#repository-layout)
3. [What Is Built](#what-is-built)
4. [Technology Stack](#technology-stack)
5. [Architecture](#architecture)
6. [Backend](#backend)
7. [Status](#status)
8. [Documentation](#documentation)

---

## What is ThreadIQ

ThreadIQ is designed to function as a continuously learning personal fashion assistant rather than an isolated question-answer chatbot. Users can:

- Create a personal **style profile** (gender, age group, preferred styles, colors, budget, occasions)
- Chat naturally with an **AI stylist**
- Receive **personalized outfit recommendations**
- **Save** favorite looks and revisit them
- Improve recommendations over time through conversation history

The platform is split into three independently scalable layers:

- **Frontend** — Next.js application (implemented)
- **Backend** — Node.js + Express business logic, auth, persistence, AI orchestration (built)
- **AI Service** — Python FastAPI microservice responsible for fashion intelligence (built)

---

## Repository Layout

```text
ThreadIQ/
│
├── backend/          # Node.js + Express + Prisma API (implemented)
├── ai-service/       # Python FastAPI AI engine (implemented)
├── frontend/         # Next.js application (implemented)
├── shared/           # Shared contracts — API envelope, error codes, domain types
├── scripts/          # Dev/ops helpers (check-all, dev-up)
├── docs/             # PRD, System Architecture, Features
├── LICENSE
└── README.md
```

---

## What Is Built

Everything under `backend/`, `ai-service/`, `frontend/`, `shared/`, and `scripts/` is implemented and verified.

### Backend — implemented

- **Authentication & accounts**
  - Email registration, login, logout, password change, account deletion
  - JWT access tokens (default 15 min) + opaque refresh tokens
  - Refresh-token **rotation** with SHA-256 hashing and **reuse detection** (a reused token revokes the whole token family)
  - Refresh token delivered as an `HttpOnly; SameSite=Lax` cookie scoped to `/api/v1/auth`
  - Google OAuth login endpoint (code path implemented; requires real client credentials to test)
- **User & style profile**
  - View/update profile, style-profile upsert (`PUT`), fetch, delete
- **Chat**
  - Chat session CRUD (create, list, get, rename, archive, delete)
  - Send message with **idempotent replays** via a client-supplied `clientMessageId` (duplicate sends never create duplicate messages)
  - List messages, list per-session recommendations
- **Recommendations & saved looks**
  - AI-generated recommendations stored per session; saved looks can be created from a recommendation
- **Dashboard**
  - Summary endpoint (conversations, messages, recommendations, saved looks, style profile presence)
- **AI orchestration**
  - Resilient AI client: timeout, bounded retries with exponential backoff, structured-response validation (zod), and domain errors — AI failures surface as `502`/`503`, never as generic 500s
- **Cross-cutting**
  - Zod request validation (`body` / `params` / `query`) → standardized `422`
  - Central error handler with consistent `{ success, data | error }` envelope and `requestId` tracing
  - Helmet security headers, CORS, request sanitization (XSS), rate limiting (global, auth, chat)
  - Pino structured logging
  - Prisma schema + applied migrations + idempotent seed (admin & demo users)

### Verified

| Gate | Result |
|------|--------|
| `npm run typecheck` | pass |
| `npm run lint` | 0 errors |
| `npm run format:check` | pass |
| `npm run build` | pass |
| `npm test` | 34/34 unit tests |
| E2E smoke (`npx tsx e2e-smoke.tmp.ts`) | 38/38 checks against real PostgreSQL |

### AI Service — implemented

The Python FastAPI engine owns all fashion intelligence. It consumes the backend's
request payload, builds an LLM-safe context, renders strict prompt templates, calls a
pluggable LLM provider, validates and repairs the model output, and returns a normalized
envelope the backend validates with zod.

- **Endpoints** — `GET /health` (liveness) and `POST /api/v1/ai/recommendations/generate`
- **Providers** — `openai`, `groq`, `gemini`, `claude`, `ollama`, selected via `AI_PROVIDER`
  (Groq/Ollama use the OpenAI-compatible protocol; Gemini/Claude use their native HTTP APIs)
- **Resilience** — per-provider circuit breaker, retries with exponential backoff + jitter,
  deterministic domain errors (`502`/`503`) that never mask internal failures
- **Safety** — fail-fast configuration validation, PII redaction, prompt/context bounds,
  strict `{{placeholder}}` rendering (missing/unused placeholders raise), request-id tracing,
  optional service-to-service API key auth
- **Clean architecture** — `routers → services → recommendation (engine/validator/formatter)`,
  provider registry + DI container (`app/dependencies/container.py`), fully faked/mocked in tests

### Verified

| Gate | Result |
|------|--------|
| `ruff check app tests` | 0 errors |
| `ruff format --check app tests` | pass |
| `mypy app` (strict) | 0 errors (48 files) |
| `pytest -q` | 74/74 tests |

See [`ai-service/README.md`](ai-service/README.md) for setup, the wire contract, and provider configuration.

### Frontend — implemented

A Next.js (App Router) + TypeScript + Tailwind application covering the full product:

- **Landing page** — marketing hero, features, benefits, how-it-works, testimonials, FAQ, footer
- **Auth** — login & registration forms wired to the backend, redirect-if-authed guard
- **App shell** — responsive sidebar + topbar, `RequireAuth` session guard, global loading/error states
- **Dashboard** — greeting, style-profile prompt card, stats, recent conversations, quick-start prompts, recent recommendations (save-look action)
- **Stylist chat** — session list, message composer with optimistic sends + typing indicator, idempotent replay via `clientMessageId`, suggested prompts
- **History** — paginated chat sessions with rename / archive / delete
- **Looks** — saved looks grid with detail dialog and delete
- **Profile** — style-profile upsert (chips for styles/colors/occasions) and profile editing
- **Settings** — change password, theme toggle, account actions

### Verified

| Gate | Result |
|------|--------|
| `npm run lint` | 0 errors |
| `npm run build` | pass (11 routes) |

### Shared contracts (`shared/`) — implemented

A TypeScript package (`@threadiq/shared`) holding the API response envelope,
error codes, and wire-level domain types — the single source of truth for the
backend ↔ frontend contract. Builds cleanly with `tsc`. See
[`shared/README.md`](shared/README.md).

### Dev scripts (`scripts/`) — implemented

- `check-all.ps1` — runs every verification gate across the repo
- `dev-up.ps1` — installs deps and starts AI service, backend, and frontend in separate windows

---

## Technology Stack

| Layer | Technology |
|--------|------------|
| Backend | Node.js 20+, Express 5, TypeScript (ESM, NodeNext) |
| ORM | Prisma 6 + PostgreSQL |
| Validation | Zod 3 |
| Auth | jsonwebtoken, bcryptjs, google-auth-library |
| Logging | pino / pino-http |
| AI Service | Python, FastAPI (implemented) |
| Frontend | Next.js, TypeScript, Tailwind CSS, shadcn/ui, React Query, Zustand |
| AI | OpenAI / Groq / Gemini / Claude / Ollama *(via the AI service)* |
| Testing | Vitest, Supertest, Pytest |

---

## Architecture

```text
Next.js Frontend ──> Express API ──> PostgreSQL (via Prisma)
                          │
                          └──> Python FastAPI (AI Service) ──> OpenAI / Groq / Gemini / Claude / Ollama
```

The Express backend is the only writer to the database. It owns business logic, auth, validation, and AI orchestration; the Python service owns context building, prompt engineering, and recommendation generation, and never touches the database or auth directly.

The API follows a controller → service → repository layering with an inversion-of-control container (`src/config/container.ts`) so services and repositories can be unit-tested with lightweight mocks. The AI service mirrors this: routers → services → recommendation engine, wired through a DI container (`ai-service/app/dependencies/container.py`) so providers can be faked in tests.

---

## Backend

### Getting started

```bash
cd backend
npm install

# 1. Configure environment
cp .env.example .env        # set DATABASE_URL, JWT secrets, etc.

# 2. Create the database and apply migrations
npx prisma migrate dev

# 3. (optional) seed admin + demo users
npx prisma db seed

# 4. Run
npm run dev                 # tsx watch, defaults to http://localhost:4000
```

Seeded accounts (from `SEED_*` env vars):

| Email | Password |
|-------|----------|
| `admin@threadiq.local` | `Threadiq@123` |
| `demo@threadiq.local` | `Threadiq@123` |

### Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start dev server with hot reload (`tsx watch`) |
| `npm run build` | `prisma generate` + compile with `tsc` |
| `npm start` | Run compiled server from `dist/` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` / `format:check` | Prettier |
| `npm test` / `test:watch` | Vitest unit tests |
| `npm run prisma:*` | `generate` / `validate` / `migrate` / `deploy` / `seed` |

### Environment variables

All variables are documented in `backend/.env.example`. The only ones required to boot are `DATABASE_URL`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`. `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are needed for Google login, and `AI_SERVICE_URL` points at the Python service (default `http://localhost:8100`).

### API overview

All versioned endpoints live under `/api/v1`. Protected routes require an `Authorization: Bearer <accessToken>` header; the refresh token travels in the `threadiq_refresh` HttpOnly cookie.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | — | Liveness probe |
| POST | `/api/v1/auth/register` | — | Register a new account |
| POST | `/api/v1/auth/login` | — | Email + password login |
| POST | `/api/v1/auth/google` | — | Google OAuth login |
| POST | `/api/v1/auth/refresh` | — | Rotate refresh token |
| POST | `/api/v1/auth/logout` | — | Revoke refresh token |
| GET | `/api/v1/auth/me` | yes | Current user via token |
| GET | `/api/v1/users/me` | yes | Current user profile |
| PATCH | `/api/v1/users/me` | yes | Update profile |
| POST | `/api/v1/users/me/change-password` | yes | Change password |
| DELETE | `/api/v1/users/me` | yes | Delete account |
| GET | `/api/v1/style-profile/` | yes | Get style profile |
| PUT | `/api/v1/style-profile/` | yes | Upsert style profile |
| DELETE | `/api/v1/style-profile/` | yes | Delete style profile |
| POST | `/api/v1/chat/sessions` | yes | Create chat session |
| GET | `/api/v1/chat/sessions` | yes | List sessions (paginated) |
| GET | `/api/v1/chat/sessions/:sessionId` | yes | Get session |
| PATCH | `/api/v1/chat/sessions/:sessionId` | yes | Rename session |
| POST | `/api/v1/chat/sessions/:sessionId/archive` | yes | Archive session |
| DELETE | `/api/v1/chat/sessions/:sessionId` | yes | Delete session |
| POST | `/api/v1/chat/sessions/:sessionId/messages` | yes | Send a message (idempotent) |
| GET | `/api/v1/chat/sessions/:sessionId/messages` | yes | List messages |
| GET | `/api/v1/chat/sessions/:sessionId/recommendations` | yes | List session recommendations |
| GET | `/api/v1/recommendations` | yes | List my recommendations |
| GET | `/api/v1/recommendations/:recommendationId` | yes | Get recommendation |
| POST | `/api/v1/saved-looks/from-recommendation/:recommendationId` | yes | Save a look from a recommendation |
| GET | `/api/v1/saved-looks` | yes | List saved looks |
| GET | `/api/v1/saved-looks/:savedLookId` | yes | Get saved look |
| DELETE | `/api/v1/saved-looks/:savedLookId` | yes | Delete saved look |
| GET | `/api/v1/dashboard/summary` | yes | Dashboard summary stats |

Responses use a consistent envelope:

```json
{ "success": true, "data": { ... } }
{ "success": false, "error": { "code": "NOT_FOUND", "message": "...", "requestId": "..." } }
```

### End-to-end smoke test

A temporary smoke script exercises the whole API against a real database:

```bash
cd backend
npx tsx e2e-smoke.tmp.ts
```

It is currently a temporary dev artifact, excluded from version control via `*.tmp.ts` in the root `.gitignore`. With the AI service running (and a provider key configured in `ai-service/.env`), the `send message` check transitions from `502` to a full recommendation round-trip.

---

## Frontend

### Getting started

```bash
cd frontend
npm install

# 1. Configure environment (points at the running backend)
cp .env.example .env        # set NEXT_PUBLIC_API_URL, defaults to http://localhost:4000/api/v1

# 2. Run
npm run dev                 # Next.js dev server, http://localhost:3000
```

The frontend talks to the backend over HTTP (Bearer token in `Authorization`
header + refresh token in the `threadiq_refresh` cookie, `credentials: "include"`),
so run the backend first. An access token lives in localStorage (`threadiq.auth.v1`);
on `401` the client transparently rotates the refresh token and retries once.

### Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build (`next build`) |
| `npm run lint` | ESLint |
| `npm run start` | Serve the production build |

---

## Status

| Component | Status |
|-----------|--------|
| Backend API | ✅ Implemented & verified |
| Authentication (email/JWT/refresh) | ✅ Implemented |
| Style profile | ✅ Implemented |
| Chat sessions & messages | ✅ Implemented |
| Recommendations & saved looks | ✅ Implemented |
| Dashboard summary | ✅ Implemented |
| Database schema + migrations | ✅ Applied to PostgreSQL |
| AI client (orchestration/retries) | ✅ Implemented |
| AI service (Python FastAPI) | ✅ Implemented & verified (74 tests) |
| AI providers (OpenAI/Groq/Gemini/Claude/Ollama) | ✅ Implemented (need live keys for production) |
| Frontend (Next.js) | ✅ Implemented & verified (lint + build pass) |
| Shared contracts | ✅ Implemented (`shared/`) |
| Dev scripts | ✅ Implemented (`scripts/`) |
| Google OAuth (live) | 🔶 Code path present; needs real credentials |
| Live AI recommendations | 🔶 Needs the AI service running + a provider key |

---

## Documentation

- [`docs/PRD.md`](docs/PRD.md) — product requirements
- [`docs/System_Architecture.md`](docs/System_Architecture.md) — system architecture
- [`docs/features.md`](docs/features.md) — features documentation
- [`ai-service/README.md`](ai-service/README.md) — AI service setup, wire contract, providers
- [`shared/README.md`](shared/README.md) — shared contracts package

---

## License

[MIT](LICENSE)

## Hosting a private beta

See the [private beta release gate](docs/private-beta.md) for hosting settings, disabled provider features, and the smoke checks required before sharing.

## Device studio

The homepage now opens a no-account, device-local wardrobe and outfit planner. Camera top preview is a compositing feature, not generative replacement. The separate account workspace requires the backend. See [device studio](docs/device-studio.md) for storage, privacy and verification details.
