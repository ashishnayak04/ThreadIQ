# Product Requirements Document (PRD)

# ThreadIQ
### AI-Powered Personal Fashion Intelligence Platform

**Version:** 1.0  
**Status:** In Development — Backend MVP implemented  
**Author:** Ashish Nayak

---

# Table of Contents

1. Executive Summary
2. Implementation Status
3. Vision Statement
4. Mission Statement
5. Problem Statement
6. Proposed Solution
7. Product Goals
8. Target Users
9. User Persona
10. User Journey
11. Product Modules
12. Functional Requirements
13. Non-Functional Requirements
14. Technology Stack
15. AI Workflow
16. AI Service Responsibilities
17. MVP Scope
18. Future Roadmap
19. Success Metrics
20. Competitive Advantage
21. Assumptions & Constraints
22. Risks
23. Conclusion

---

# 1. Executive Summary

ThreadIQ is an AI-powered personal fashion intelligence platform that helps users make confident fashion decisions through personalized styling recommendations.

Unlike traditional fashion applications that primarily focus on product discovery and shopping, ThreadIQ functions as an intelligent virtual stylist by understanding user preferences, occasions, budgets, and long-term style evolution.

The platform combines conversational AI, personalized user profiles, fashion knowledge, and contextual recommendations to deliver an experience that continuously improves over time.

---

# 2. Implementation Status

This document is the product specification. A separate status snapshot of what has been **built and verified** lives in the project [`README.md`](../README.md).

| Area | Status |
|------|--------|
| Backend API (Node.js/Express/Prisma) | ✅ Implemented & verified |
| Authentication, JWT, refresh-token rotation | ✅ Implemented |
| Style Profile | ✅ Implemented |
| AI Stylist chat (sessions, messages, idempotent sends) | ✅ Implemented |
| Personalized Recommendations + Saved Looks | ✅ Implemented |
| Dashboard | ✅ Implemented |
| Database schema + migrations (PostgreSQL) | ✅ Applied |
| AI client orchestration (timeout/retries/validation) | ✅ Implemented |
| AI Service (Python FastAPI) | ✅ Implemented & verified |
| Frontend (Next.js) | 🚧 Planned |
| Google OAuth (live) | 🔶 Code path present; needs real credentials |
| Live AI recommendations | 🔶 Needs the AI service running with a provider API key |

Verification: backend `typecheck`, `lint` (0 errors), `prettier`, `build`, **34 unit tests**, and a **38-check end-to-end smoke run** against a real PostgreSQL database all pass; AI service `ruff`, `mypy` (strict), and **74 tests** all pass.

---

# 3. Vision Statement

To build the world's most intelligent AI-powered personal fashion assistant that helps people express themselves confidently through personalized fashion guidance.

---

# 4. Mission Statement

To make professional fashion styling accessible to everyone by leveraging Artificial Intelligence, personalization, and modern technology.

---

# 5. Problem Statement

Millions of people struggle with daily fashion decisions due to:

- Lack of fashion knowledge
- Decision fatigue
- Different dress codes for different occasions
- Budget limitations
- Generic fashion recommendations
- Limited access to personal stylists

Current fashion applications primarily recommend products based on trends or purchase history rather than understanding individual preferences.

Similarly, generic AI assistants can answer fashion-related questions but lack persistent personalization, structured fashion knowledge, and long-term user understanding.

This creates a significant gap between generic AI assistance and truly personalized fashion guidance.

---

# 6. Proposed Solution

ThreadIQ provides an intelligent AI fashion assistant capable of understanding user preferences, conversation history, style profile, and fashion context to deliver highly personalized recommendations.

The platform enables users to:

- Create a personal style profile
- Chat naturally with an AI stylist
- Receive personalized outfit recommendations
- Save favorite outfits
- Build a long-term fashion profile
- Continuously improve recommendations based on interactions

---

# 7. Product Goals

## Business Goals

- Build a scalable AI-powered fashion platform
- Deliver a premium user experience
- Create a foundation for future SaaS capabilities

## User Goals

- Reduce outfit decision time
- Improve fashion confidence
- Receive personalized styling advice

## Technical Goals

- Modular architecture
- Scalable backend
- Independent AI service
- Production-ready application

---

# 8. Target Users

## Primary Users

- Students
- Working Professionals
- Fashion Enthusiasts
- Online Shoppers

## Secondary Users

- Stylists
- Fashion Influencers
- Clothing Brands

---

# 9. User Persona

## Sarah

**Age:** 24

**Profession:** Software Engineer

### Goals

- Dress professionally
- Save time
- Improve confidence

### Pain Points

- Doesn't know what matches
- Wastes time selecting outfits
- Unsure about dress codes

ThreadIQ helps Sarah receive personalized outfit suggestions within seconds.

---

# 10. User Journey

```
User Registration
        ↓
Complete Style Profile
        ↓
Open Dashboard
        ↓
Start AI Conversation
        ↓
AI Understands Context
        ↓
Personalized Recommendation
        ↓
Save Outfit
        ↓
Future Recommendations Improve
```

---

# 11. Product Modules

| Module | Priority |
|----------|----------|
| Authentication | High |
| Dashboard | High |
| Style Profile | High |
| AI Stylist | High |
| Personalized Recommendations | High |
| Chat History | Medium |
| Saved Looks | Medium |
| Settings | Medium |

---

## Authentication

- Email Registration
- Email Login
- Google OAuth
- JWT Authentication

---

## Dashboard

Displays:

- Recent Conversations
- Saved Looks
- Personalized Suggestions
- Daily Style Tips

---

## Style Profile

Stores:

- Gender
- Age Group
- Preferred Style
- Favorite Colors
- Budget
- Occasion Preferences

---

## AI Fashion Stylist

Supports conversations like:

- What should I wear today?
- Suggest an interview outfit.
- Recommend a wedding outfit.
- What colors suit navy blue?

---

## Personalized Recommendations

Recommendations consider:

- User Profile
- Budget
- Occasion
- Conversation History
- Fashion Knowledge

---

## Saved Looks

Allows users to bookmark and revisit favorite outfit recommendations.

---

## Chat History

Stores previous conversations to improve future recommendations.

---

# 12. Functional Requirements

The system shall:

- Register new users
- Authenticate users securely
- Maintain user profiles
- Store fashion preferences
- Generate AI recommendations
- Save conversations
- Save outfit recommendations
- Manage user settings
- Maintain personalized user context

---

# 13. Non-Functional Requirements

## Performance

- API Response < 2 seconds
- AI Response < 5 seconds

## Security

- JWT Authentication
- Password Hashing
- HTTPS
- Secure Environment Variables

## Scalability

- Modular Backend
- Stateless APIs
- Independent AI Service

## Reliability

- 99% uptime target

## Maintainability

- Modular architecture
- Clean codebase
- Service separation

---

# 14. Technology Stack

| Layer | Technology |
|--------|------------|
| Frontend | Next.js, TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Node.js, Express.js, TypeScript |
| ORM | Prisma |
| AI Service | Python, FastAPI |
| Database | PostgreSQL |
| Authentication | JWT, Google OAuth |
| Storage | Cloudinary |
| Cache | Redis *(Future)* |
| Queue | BullMQ *(Future)* |
| AI | OpenAI / Groq |
| Future AI | LangChain, ChromaDB/Qdrant, OpenCV |

---

# 15. AI Workflow

```
User Question
        ↓
Next.js Frontend
        ↓
Node.js Backend
        ↓
Load User Profile
        ↓
Load Chat History
        ↓
Python AI Service
        ↓
Prompt Builder
        ↓
OpenAI / Groq
        ↓
Personalized Recommendation
        ↓
Node Saves Conversation
        ↓
Response to User
```

---

# 16. AI Service Responsibilities

The AI service is implemented as an independent Python FastAPI microservice.

Responsibilities include:

- Prompt Engineering
- Fashion Recommendation Generation
- Personalized Styling Logic
- Conversation Context Processing
- Fashion Knowledge Integration
- Future RAG Support
- Future Image Analysis
- Future Computer Vision

The AI service does **not** handle:

- Authentication
- Authorization
- Business Logic
- Database Management

---

# 17. MVP Scope

## Included

- Authentication
- Dashboard
- Style Profile
- AI Stylist
- Personalized Recommendations
- Chat History
- Saved Looks

## Excluded

- Virtual Try-On
- Body Detection
- Wardrobe Scanner
- Shopping Integrations
- Image Understanding
- AI Closet

---

# 18. Future Roadmap

## Phase 2

- Wardrobe Manager
- Smart Outfit Generator
- Shopping Recommendations

## Phase 3

- Image Understanding
- AI Closet
- Body Shape Detection

## Phase 4

- Virtual Try-On
- Fashion Community
- Premium Subscription
- AI Fashion Analytics

---

# 19. Success Metrics

The success of ThreadIQ will be measured using:

- User Registrations
- Monthly Active Users
- Daily AI Conversations
- Saved Outfit Recommendations
- User Retention
- Recommendation Accuracy
- Session Duration

---

# 20. Competitive Advantage

Unlike traditional e-commerce platforms that focus on selling products or generic AI chatbots that provide one-time responses, ThreadIQ builds a long-term understanding of each user.

By combining persistent user profiles, conversational memory, fashion knowledge, and AI-powered reasoning, the platform continuously improves its recommendations over time.

ThreadIQ is designed to function as a continuously learning personal fashion assistant rather than simply answering isolated questions.

---

# 21. Assumptions & Constraints

## Assumptions

- Users have internet connectivity.
- Users provide accurate style preferences.
- AI providers remain available.

## Constraints

- AI recommendations depend on third-party LLM APIs.
- MVP focuses on conversational recommendations.
- Advanced computer vision features are outside the MVP scope.

---

# 22. Risks

Potential risks include:

- Dependency on external AI providers
- LLM API costs
- Fashion trends changing over time
- User privacy expectations
- AI recommendation accuracy

---

# 23. Conclusion

ThreadIQ is designed to become a comprehensive AI-powered fashion intelligence platform rather than a traditional styling application.

By combining modern web technologies, scalable backend architecture, personalized user experiences, and specialized AI services, the platform establishes a strong foundation for future innovations such as wardrobe intelligence, multimodal image understanding, body analysis, and virtual try-on.

Its modular architecture ensures maintainability, scalability, and long-term adaptability while delivering meaningful value to users from the very first release.
