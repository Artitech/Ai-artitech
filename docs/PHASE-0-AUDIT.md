# Artitech Phase 0 Audit and Migration Strategy

Status: implemented on the phase-0-safety-checkpoint branch. The main branch remains unchanged.

## Current architecture

- Root-level static HTML, CSS, and browser JavaScript.
- One Node.js + Express server serving static assets and exposing POST /chat.
- Hugging Face Router is called server-side with HF_API_KEY.
- Chat context was process-global and unbounded.
- Browser chat titles were held only in a temporary JavaScript array.
- No database, authentication, authorization, typed contracts, CI, or automated tests existed.

## Phase 0 risks addressed

- Added bounded JSON parsing and chat message validation.
- Added configurable CORS allow-list and basic security headers.
- Added provider timeout, HTTP-status checks, safe provider errors, and missing-key handling.
- Replaced the shared global history with bounded per-browser server memory. This is a bridge, not persistent storage or authentication.
- Added a reset endpoint so New Chat resets server context as well as the visible UI.
- Removed unsafe client innerHTML rendering; messages now use textContent.
- Added a health endpoint and smoke tests.
- Added .env.example without any credential value.

## What remains intentionally deferred

- React + TypeScript + Vite migration.
- PostgreSQL schema and migrations.
- Registration, login, sessions, verification, and password reset.
- Persistent conversations, search, rename, delete, archive, pin, and ownership checks.
- AI service interface, context summaries, streaming, and Markdown rendering.
- Premium neural UI, dashboard, student tools, documents, projects, memory, notifications, analytics, and PWA.

## Target architecture

React/Vite/TypeScript client -> TypeScript Express API -> domain services/repositories -> PostgreSQL. The AI layer will expose an AIService interface with a Hugging Face provider first and future providers behind the same contract.

## Database strategy

Start with users, sessions, user settings, conversations, and messages. Add projects/files, documents/chunks, memories, tasks, study plans/sessions, flashcards, quizzes/attempts, notifications, and activity logs in later migrations. Every user-owned table must carry an owner relationship and protected queries must enforce it server-side.

## Authentication strategy

Use server-managed, HttpOnly, SameSite cookies and securely hashed passwords. Registration, login, logout, email verification, password reset, session persistence, protected routes, and profile management belong in the auth milestone. No authentication secret belongs in frontend code.

## Migration milestones

1. Phase 0: stabilize prototype and create safety checkpoint.
2. Phase 1: React/TypeScript/Vite and shared contracts.
3. Phase 2: authentication and protected routing.
4. Phase 3: PostgreSQL and migrations.
5. Phase 4: persistent per-user chat and context budgeting.
6. Phase 5: Artitech design system and neural UI.
7. Phase 6-13: dashboard, student center, problem solver, documents, workspaces/memory, tasks/notifications/analytics, PWA, security/performance polish.
