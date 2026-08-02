# ThreadIQ

### AI-Powered Personal Fashion Intelligence Platform

An AI-powered virtual fashion stylist that understands a user's preferences, occasions, budget, and conversation history to deliver personalized styling recommendations.

> **Implementation status:** the **backend (Node.js/Express/Prisma)** is fully implemented, verified with unit tests (34), an end-to-end smoke suite (38 checks) against a real PostgreSQL database, and passing lint/typecheck/build. The **frontend**, **AI service**, and **shared packages** are planned but not yet built. See [Status](#status).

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

- **Frontend** — Next.js application (planned)
- **Backend** — Node.js + Express business logic, auth, persistence, AI orchestration (built)
- **AI Service** — Python FastAPI microservice responsible for fashion intelligence (planned)

---

## Repository Layout

```text
ThreadIQ/
│
├── backend/          # Node.js + Express + Prisma API (implemented)
├── ai-service/       # Python FastAPI microservice (planned, empty)
├── frontend/         # Next.js application (planned, empty)
├── shared/           # Shared contracts/packages (planned, empty)
├── scripts/          # Dev/ops helpers (planned, empty)
├── docs/             # PRD, System Architecture, Features
├── LICENSE
└── README.md
```

---

## What Is Built

Everything under `backend/` is implemented and verified. The other folders are placeholders for future work.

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

---

## Technology Stack

| Layer | Technology |
|--------|------------|
| Backend | Node.js 20+, Express 5, TypeScript (ESM, NodeNext) |
| ORM | Prisma 6 + PostgreSQL |
| Validation | Zod 3 |
| Auth | jsonwebtoken, bcryptjs, google-auth-library |
| Logging | pino / pino-http |
| AI Service | Python, FastAPI *(planned)* |
| Frontend | Next.js, TypeScript, Tailwind CSS, shadcn/ui *(planned)* |
| AI | OpenAI / Groq *(via the AI service)* |
| Testing | Vitest, Supertest |

---

## Architecture

```text
Next.js Frontend ──> Express API ──> PostgreSQL (via Prisma)
                          │
                          └──> Python FastAPI (AI Service) ──> OpenAI / Groq
```

The Express backend is the only writer to the database. It owns business logic, auth, validation, and AI orchestration; the Python service owns prompt engineering and recommendation generation and never touches the database or auth directly.

The API follows a controller → service → repository layering with an inversion-of-control container (`src/config/container.ts`) so services and repositories can be unit-tested with lightweight mocks.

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

All variables are documented in `backend/.env.example`. The only ones required to boot are `DATABASE_URL`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`. `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are needed for Google login, and `AI_SERVICE_URL` points at the (not yet built) Python service.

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

It is currently a temporary dev artifact, excluded from version control via `*.tmp.ts` in the root `.gitignore`; when the AI service is running, the `send message` check transitions from `502` to a full recommendation round-trip.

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
| AI service (Python FastAPI) | 🚧 Planned |
| Frontend (Next.js) | 🚧 Planned |
| Shared packages | 🚧 Planned |
| Google OAuth (live) | 🔶 Code path present; needs real credentials |
| Live AI recommendations | 🔶 Needs the Python service running |

---

## Documentation

- [`docs/PRD.md`](docs/PRD.md) — product requirements
- [`docs/System_Architecture.md`](docs/System_Architecture.md) — system architecture
- [`docs/features.md`](docs/features.md) — features documentation

---

## License

[MIT](LICENSE)
