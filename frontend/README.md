# ThreadIQ Frontend

The Next.js (App Router) client for ThreadIQ — an AI-powered personal fashion
stylist. Built with TypeScript, Tailwind CSS v4, shadcn/ui-style components,
TanStack Query, and Zustand.

## Getting started

```bash
npm install

# 1. Configure environment (points at the running backend)
cp .env.example .env        # set NEXT_PUBLIC_API_URL (default http://localhost:4000/api/v1)

# 2. Run the dev server
npm run dev                 # http://localhost:3000
```

The backend must be running first; see the repository [`README.md`](../README.md).

## Routes

| Route | Description |
|-------|-------------|
| `/` | Marketing landing page |
| `/login` / `/register` | Authentication |
| `/dashboard` | Personalized dashboard summary |
| `/stylist` | New stylist conversation |
| `/stylist/[sessionId]` | Continue an existing conversation |
| `/history` | Chat session history |
| `/looks` | Saved looks |
| `/profile` | Style profile + profile editing |
| `/settings` | Password, theme, account actions |

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build (`next build`) |
| `npm run lint` | ESLint |
| `npm run start` | Serve the production build |

## API wiring

All requests go through `src/lib/api/client.ts`, which attaches the Bearer token,
uses `credentials: "include"` for the refresh cookie, transparently rotates the
access token on `401`, and dispatches a `threadiq:session-expired` event to
redirect to login when the session cannot be recovered. Domain types mirror the
backend contract (see [`../shared`](../shared) for the canonical definitions).
