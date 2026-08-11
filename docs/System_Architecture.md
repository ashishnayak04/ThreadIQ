# System Architecture

# ThreadIQ
### AI-Powered Personal Fashion Intelligence Platform

**Version:** 1.0

---

# Table of Contents

1. Overview
2. Architecture Principles
3. High-Level Architecture
4. Data Flow Diagram (Level 0)
5. Data Flow Diagram (Level 1)
6. Technology Responsibilities
7. Component Architecture
8. Authentication Flow
9. AI Request Flow
10. API Lifecycle
11. Database Flow
12. Deployment Architecture
13. Project Structure
14. Module Responsibilities
15. Security Architecture
16. Scalability Strategy
17. Future Architecture
18. Design Decisions
19. Architecture Summary
20. Implementation Notes

---

# 1. Overview

ThreadIQ follows a modular microservice-based architecture designed for scalability, maintainability, and future AI expansion.

Instead of placing all application logic inside one backend, the system separates responsibilities into three independent layers:

- Presentation Layer
- Application Layer
- Artificial Intelligence Layer

This architecture allows each service to evolve independently while maintaining clean communication between components.

---

# Architecture Goals

- Clean Architecture
- Modular Design
- Independent AI Service
- Easy Scalability
- Secure Authentication
- High Performance
- Future AI Expansion

---

# 2. Architecture Principles

ThreadIQ is built on the following principles.

## Separation of Concerns

Every service has one responsibility.

| Service | Responsibility |
|----------|---------------|
| Next.js | User Interface |
| Express.js | Business Logic |
| Python AI | Artificial Intelligence |
| PostgreSQL | Data Persistence |

---

## Scalability

Every layer should be independently scalable.

Example:

- Multiple Express servers
- Multiple AI servers
- Managed PostgreSQL
- CDN for frontend

---

## Maintainability

Every module should remain isolated.

Authentication should never know how AI works.

AI should never know how authentication works.

Database should never contain business logic.

---

# 3. High-Level Architecture

```mermaid
flowchart LR

User((User))

User --> Frontend

subgraph Frontend
A[Next.js Application]
end

A --> Backend

subgraph Backend
B[Node.js + Express]
end

B --> DB[(PostgreSQL)]

B --> AI

subgraph AI
C[Python FastAPI]
end

C --> LLM[OpenAI / Groq]

B --> Cloudinary

Cloudinary[(Cloudinary)]

B --> Redis[(Redis)]

Redis --> B
```

---

# System Layers

## Presentation Layer

Responsible for

- User Interface
- Navigation
- State Management
- Authentication Screens
- Chat Interface
- Dashboard
- Settings

Technology

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui

---

## Business Layer

Responsible for

- Authentication
- Authorization
- User Management
- Database Operations
- Business Rules
- API Validation
- AI Service Communication

Technology

- Node.js
- Express.js
- Prisma

---

## AI Layer

Responsible for

- Prompt Engineering
- AI Conversations
- Recommendation Engine
- Context Building
- Personalized Styling

Technology

- Python
- FastAPI

---

## Data Layer

Responsible for

- Persistent Storage
- User Data
- Chats
- Recommendations
- Saved Looks

Technology

- PostgreSQL

---

# 4. Data Flow Diagram (Level 0)

```mermaid
flowchart LR

User((User))

System[ThreadIQ Platform]

Database[(PostgreSQL)]

AI[AI Engine]

User --> System

System --> Database

System --> AI

AI --> System

Database --> System

System --> User
```

---

# DFD Explanation

The user communicates only with the ThreadIQ platform.

The platform is responsible for

- Authentication
- Business Logic
- AI Communication
- Database Operations

The AI Engine generates recommendations while PostgreSQL stores all persistent information.

---

# 5. Data Flow Diagram (Level 1)

```mermaid
flowchart TD

User

A[Authentication]

B[Dashboard]

C[AI Stylist]

D[Recommendation Engine]

E[(PostgreSQL)]

F[Python AI]

G[OpenAI / Groq]

User --> A

A --> B

B --> C

C --> D

D --> F

F --> G

D --> E

E --> B
```

---

# Request Flow

User Login

↓

Dashboard

↓

AI Chat

↓

Recommendation Engine

↓

Python AI

↓

LLM

↓

Recommendation

↓

Database

↓

Dashboard

---

# 6. Technology Responsibilities

## Next.js

Responsible for

- Landing Page
- Authentication Pages
- Dashboard
- Chat UI
- Profile
- Saved Looks
- Settings

Next.js never communicates directly with PostgreSQL.

---

## Node.js + Express

Responsible for

- Authentication
- JWT
- Google Login
- User CRUD
- Chat CRUD
- Recommendation Storage
- Calling Python AI Service
- Validation
- API Responses

Node.js is the primary backend.

---

## Python FastAPI

Responsible for

- Prompt Construction
- LLM Communication
- Recommendation Generation
- Fashion Intelligence
- Context Processing

Python does not handle authentication.

Python does not manage business logic.

---

## PostgreSQL

Stores

- Users
- Profiles
- Chat Sessions
- Messages
- Recommendations
- Saved Looks

PostgreSQL is accessed through Prisma ORM.

---

# 7. Component Architecture

The application follows a modular component-based architecture where each service is responsible for a specific domain.

```mermaid
flowchart TB

subgraph Frontend
A[Landing Page]
B[Authentication]
C[Dashboard]
D[AI Chat]
E[Profile]
F[Saved Looks]
G[Settings]
end

subgraph Backend
H[Authentication Module]
I[User Module]
J[Chat Module]
K[Recommendation Module]
L[Storage Module]
M[AI Service Client]
end

subgraph AI
N[Prompt Builder]
O[Context Builder]
P[Recommendation Engine]
Q[LLM Provider]
end

subgraph Database
R[(PostgreSQL)]
end

A --> H
B --> H
C --> I
D --> J
E --> I
F --> K
G --> I

H --> R
I --> R
J --> R
K --> R
L --> R

J --> M
M --> N
N --> O
O --> P
P --> Q
```

---

# Component Responsibilities

## Frontend

Responsible for

- Rendering UI
- Authentication Screens
- Dashboard
- AI Chat
- State Management
- API Communication

---

## Backend

Responsible for

- Business Logic
- Authentication
- User Management
- Database CRUD
- Calling AI Service
- File Upload Management

---

## AI Service

Responsible for

- Prompt Engineering
- Personalized Styling
- AI Context Building
- Fashion Intelligence
- Recommendation Generation

---

## Database

Responsible for

- Persistent Storage
- User Information
- Style Profiles
- Conversations
- Saved Looks

---

# 8. Authentication Flow

```mermaid
sequenceDiagram

actor User

participant Frontend

participant Backend

participant Database

User->>Frontend: Login

Frontend->>Backend: POST /login

Backend->>Database: Verify User

Database-->>Backend: User Data

Backend-->>Frontend: JWT Token

Frontend-->>User: Login Successful
```

---

# Authentication Process

1. User enters credentials.

2. Backend validates user.

3. Password is verified.

4. JWT token generated.

5. Frontend stores JWT securely.

6. Future requests include Authorization Header.

---

# Authorization Flow

```mermaid
flowchart LR

User

↓

JWT

↓

Express Middleware

↓

Verify Token

↓

Protected Route

↓

Controller

↓

Database
```

---

# 9. AI Request Flow

```mermaid
sequenceDiagram

actor User

participant Frontend

participant Backend

participant Database

participant AI

participant LLM

User->>Frontend: Ask Question

Frontend->>Backend: POST /chat

Backend->>Database: Load User Profile

Backend->>Database: Load Chat History

Backend->>AI: Send Context

AI->>LLM: Generate Response

LLM-->>AI: Recommendation

AI-->>Backend: AI Response

Backend->>Database: Save Conversation

Backend-->>Frontend: Response

Frontend-->>User: Display Recommendation
```

---

# AI Processing Pipeline

```mermaid
flowchart TD

Question

↓

User Context

↓

Style Profile

↓

Conversation History

↓

Prompt Builder

↓

LLM

↓

AI Recommendation

↓

Backend

↓

Database

↓

Frontend
```

---

# AI Responsibilities

The AI Service performs

- Prompt Engineering
- User Context Processing
- Style Recommendation
- Fashion Knowledge Integration
- Outfit Suggestions
- Occasion Analysis

The AI Service never performs

- Authentication
- Authorization
- Database CRUD
- User Management

---

# 10. API Lifecycle

```mermaid
flowchart TD

Client

↓

API Request

↓

Authentication Middleware

↓

Validation

↓

Controller

↓

Business Logic

↓

Prisma ORM

↓

PostgreSQL

↓

JSON Response
```

---

# API Request Lifecycle

Every request follows this flow:

1. Client sends request.

2. JWT Authentication.

3. Request validation.

4. Business logic execution.

5. Database operation.

6. AI processing (if required).

7. JSON response returned.

---

# 11. Database Flow

```mermaid
flowchart LR

User

↓

Users Table

↓

Style Profile

↓

Chat Sessions

↓

Messages

↓

Recommendations

↓

Saved Looks
```

---

# Entity Relationships

```mermaid
erDiagram

USERS ||--|| STYLE_PROFILE : owns

USERS ||--o{ CHAT_SESSION : creates

CHAT_SESSION ||--o{ CHAT_MESSAGE : contains

USERS ||--o{ SAVED_LOOKS : saves

USERS ||--o{ RECOMMENDATIONS : receives
```

---

# 12. Deployment Architecture

```mermaid
flowchart LR

Browser

↓

Vercel

↓

Express Backend

↓

PostgreSQL

Express Backend

↓

Python FastAPI

↓

OpenAI / Groq

Express Backend

↓

Cloudinary
```

---

# Deployment Strategy

## Frontend

- Vercel

---

## Backend

- Railway
- Render
- VPS
- Docker

---

## AI Service

- Railway
- Docker
- VPS

---

## Database

- PostgreSQL

---

## Storage

- Cloudinary

---

# Internal Communication

Node.js communicates with the AI Service through secure REST APIs.

Advantages

- Independent deployment
- Easier maintenance
- Better scalability
- Cleaner architecture
- Fault isolation

---
# 13. Project Structure

The project is organized using a modular architecture that separates the frontend, backend, AI service, and documentation.

```text
ThreadIQ/
│
├── frontend/
│
├── backend/
│
├── ai-service/
│
├── docs/
│
├── .github/
│
├── .env.example
│
├── docker-compose.yml
│
├── README.md
│
└── LICENSE
```

---

# Frontend Structure

```text
frontend/
│
├── app/
│
├── components/
│   ├── common/
│   ├── dashboard/
│   ├── chat/
│   ├── profile/
│   └── ui/
│
├── hooks/
│
├── lib/
│
├── services/
│
├── store/
│
├── styles/
│
├── types/
│
├── utils/
│
└── public/
```

---

# Backend Structure

```text
backend/
│
├── src/
│   ├── app.ts               # Express app assembly (helmet, cors, routes, error handler)
│   ├── server.ts            # Bootstrap, graceful shutdown
│   ├── config/              # env (zod), logger (pino), Prisma client, IoC container
│   ├── routes/              # route mounting; routes/v1/ per domain
│   ├── controllers/         # request handling per domain
│   ├── services/            # business logic per domain
│   ├── repositories/        # Prisma data access per domain
│   ├── middleware/          # authenticate, authorize, validate, sanitize, rate-limit, errors
│   ├── validators/          # zod schemas per domain
│   ├── ai/                  # AI service client + structured-response types
│   ├── helpers/             # mappers, cookie helpers, request context
│   ├── interfaces/          # service / repository contracts
│   ├── types/               # shared types + express augmentation
│   ├── utils/               # api-error, api-response, pagination, crypto, duration
│   └── constants/
│
├── prisma/
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
│
└── tests/                   # vitest unit + app smoke tests
```

---

# AI Service Structure

```text
ai-service/
│
├── app/
│   ├── main.py                 # create_app assembly, lifespan, uvicorn entrypoint
│   ├── config/                 # settings (fail-fast) + structured JSON logging
│   ├── schemas/                # wire request/response models
│   ├── context/                # normalizes backend payloads into LLM-safe context
│   ├── memory/                 # conversation-history bounding (turns + truncation)
│   ├── prompts/                # strict {{placeholder}} template rendering
│   ├── providers/              # base + openai / groq / gemini / claude / ollama
│   ├── recommendation/         # engine → validator (repair pass) → formatter
│   ├── services/               # recommendation service + provider factory (circuit breaker)
│   ├── dependencies/           # DI container + optional service-key auth
│   ├── middleware/             # request-id, access log, exception handlers
│   ├── routers/                # /health + /api/v1/ai/recommendations/generate
│   ├── exceptions/             # AIEngineError hierarchy
│   ├── models/                 # (future) enrichment models
│   └── utils/                  # redaction, JSON extraction, retry, circuit breaker
│
├── prompts/                    # system / fashion / recommendation / repair templates
├── tests/                      # unit + integration (providers faked or mocked via respx)
├── pyproject.toml              # packaging + ruff / mypy / pytest config
├── requirements.txt
├── .env.example
└── README.md
```

---

# Documentation Structure

```text
docs/
│
├── PRD.md
├── Features.md
├── System_Architecture.md
├── API.md
├── Database.md
└── assets/
```

---

# 14. Module Responsibilities

## Authentication Module

Responsible for

- User Registration
- Login
- Google OAuth
- JWT Authentication
- Password Encryption

---

## User Module

Responsible for

- User Profile
- Style Preferences
- Account Settings

---

## Dashboard Module

Responsible for

- Recent Conversations
- Saved Looks
- Personalized Suggestions
- Style Tips

---

## Chat Module

Responsible for

- Chat Sessions
- Message Storage
- Conversation History

---

## Recommendation Module

Responsible for

- Outfit Recommendations
- Personalized Styling
- Occasion-Based Suggestions

---

## AI Module

Responsible for

- Prompt Engineering
- Fashion Intelligence
- Recommendation Logic
- User Context Analysis

---

## Storage Module

Responsible for

- Image Uploads
- Profile Pictures
- Future Outfit Images

---

# 15. Security Architecture

The platform follows modern security best practices.

## Authentication

- JWT Authentication
- Google OAuth

---

## Authorization

- Protected API Routes
- Role-Based Access (Future)

---

## Password Security

- bcrypt Hashing
- Strong Password Validation

---

## API Security

- HTTPS
- Input Validation
- Request Sanitization

---

## Environment Variables

Sensitive configuration values such as API keys, database credentials, and authentication secrets are stored in environment variables and are never committed to version control.

---

# 16. Scalability Strategy

ThreadIQ is designed for horizontal scalability.

## Frontend

- Deploy independently
- CDN Caching
- Static Asset Optimization

---

## Backend

Multiple Express instances can run behind a load balancer.

---

## AI Service

Multiple AI service instances can be deployed independently depending on inference demand.

---

## Database

PostgreSQL supports indexing, connection pooling, backups, and replication for future scaling.

---

## Future Improvements

- Redis Caching
- BullMQ Background Jobs
- Rate Limiting
- API Gateway
- Monitoring
- Logging

---

# 17. Future Architecture

```mermaid
flowchart LR

User

↓

Next.js

↓

Express API

↓

Prisma ORM

↓

PostgreSQL

Express API --> Redis

Express API --> BullMQ

Express API --> Cloudinary

Express API --> Python AI

Python AI --> OpenAI

Python AI --> Vector Database

Python AI --> Image Analysis

Python AI --> Computer Vision

Vector Database --> Fashion Knowledge Base
```

---

# 18. Design Decisions

## Why Next.js?

- Server-side rendering
- App Router
- SEO support
- Excellent React ecosystem
- Production-ready architecture

---

## Why Express.js?

- Lightweight
- Flexible
- Mature ecosystem
- Easy integration with AI services

---

## Why PostgreSQL?

- Reliable relational database
- Strong consistency
- Excellent performance
- Advanced indexing and querying

---

## Why Prisma?

- Type-safe database access
- Excellent developer experience
- Migration support
- Easy schema management

---

## Why Python?

Python provides access to the industry's largest AI and machine learning ecosystem, making it ideal for prompt engineering, recommendation systems, image analysis, and future computer vision capabilities.

---

## Why Separate AI Service?

Keeping AI as an independent microservice provides:

- Better scalability
- Independent deployment
- Easier maintenance
- Technology flexibility
- Cleaner separation of responsibilities

---

# 19. Architecture Summary

ThreadIQ adopts a modern microservice-inspired architecture that separates the presentation layer, business logic, artificial intelligence, and data persistence into independent components.

The frontend provides a responsive user experience using Next.js.

The Express.js backend manages authentication, business rules, database operations, and communication with external services.

The Python AI service focuses exclusively on fashion intelligence, recommendation generation, and future AI capabilities.

PostgreSQL serves as the primary data store, while future integrations such as Redis, BullMQ, and vector databases will enhance scalability and intelligent retrieval.

This architecture provides a strong foundation for building a scalable, maintainable, and production-ready AI-powered fashion intelligence platform capable of evolving into a comprehensive personal styling ecosystem.

---

# Architecture Status

| Component | Status |
|-----------|--------|
| Backend API (Node.js/Express/Prisma) | ✅ Implemented & verified |
| PostgreSQL schema + migrations | ✅ Implemented & applied |
| Authentication (email/JWT/refresh) | ✅ Implemented |
| Recommendation Engine (storage + AI client) | ✅ Implemented |
| Chat, Style Profile, Saved Looks, Dashboard | ✅ Implemented |
| AI Service (Python FastAPI) | ✅ Implemented & verified (74 tests) |
| AI Providers (OpenAI/Groq/Gemini/Claude/Ollama) | ✅ Implemented (need live keys for production) |
| Frontend (Next.js) | ✅ Implemented & verified (lint + build pass) |
| Shared contracts (`shared/`) | ✅ Implemented |
| Image Understanding | 🚧 Future |
| Body Analysis | 🚧 Future |
| Virtual Try-On | 🚧 Future |
| RAG | 🚧 Future |

> A detailed snapshot of what is built, including verification results, lives in the project [`README.md`](../README.md).

---

# 20. Implementation Notes

The high-level architecture described above has been fully realized in the backend (`backend/`) and the AI service (`ai-service/`). Practical notes on how the design maps to code:

- **Modularity:** each domain (auth, user, style-profile, chat, recommendations, saved looks, dashboard) is split into `controller → service → repository`, wired through an IoC container (`backend/src/config/container.ts`) so unit tests can inject lightweight mocks. The AI service mirrors this with `routers → services → recommendation engine` and a DI container (`ai-service/app/dependencies/container.py`) so providers can be faked in tests.
- **Versioned API:** every backend endpoint lives under `/api/v1` (mounted in `backend/src/routes/index.ts`); the AI service exposes `POST /api/v1/ai/recommendations/generate`.
- **Authentication:** short-lived JWT access tokens plus rotating, SHA-256-hashed refresh tokens with reuse detection; the refresh token is delivered in an HttpOnly cookie scoped to `/api/v1/auth`. The AI service is called by the backend with an optional `Authorization: Bearer <AI_SERVICE_API_KEY>`.
- **AI orchestration:** `backend/src/ai/client.ts` calls `ai-service` with timeout, bounded retries + exponential backoff, and zod-validated responses; failures surface as `502`/`503` domain errors. The AI service (`ai-service/app/services/recommendation_service.py`) builds an LLM-safe context (`app/context/builder.py`), renders strict prompts (`app/prompts/builder.py`), calls a provider through a per-provider circuit breaker with retry/backoff (`app/services/provider_factory.py`, `app/utils/retry.py`), and validates/repairs structured output (`app/recommendation/validator.py`).
- **Response contract:** all endpoints return a consistent `{ success, data }` / `{ success, error }` envelope with `requestId` tracing; the AI success envelope (`{ success, data: { content, structured, meta } }`) matches the zod schema the backend validates.
- **Not yet built:** live Google OAuth (code path present, needs real credentials). Live AI recommendations need the AI service running with a provider API key.