# Artitech Phase 1 — Architecture Migration

Status: staged on the `phase-1-architecture` branch. Phase 0 remains available in PR #1; `main` is unchanged.

## What we are building

A React + TypeScript + Vite client with a maintainable entry point, while the existing Express API and `/chat` contract remain available.

## Why

The prototype's browser script and server are single-file implementations. A feature-based React client creates boundaries for chat, auth, dashboard, student tools, documents, projects, and the later design system without discarding the working AI path.

## Files created or reorganized

- `client/index.html`
- `client/src/main.tsx`
- `client/src/App.tsx`
- `client/src/styles.css`
- `server/app.js`
- `vite.config.ts`
- `tsconfig.json`

The root `server.js` is now a small compatibility entry point. The old root `index.html`, `script.js`, and `style.css` remain as a fallback until the new client is promoted.

## Dependencies

- React and React DOM
- Vite and the React Vite plugin
- TypeScript and React type definitions

The attempted `concurrently` dependency was intentionally not added because Replit's package firewall blocked its `shell-quote` dependency. Use `npm run dev` and `npm run dev:api` in separate processes during development.

## Environment variables

No new secret is required. The API continues to use `HF_API_KEY` server-side. `PORT`, `ALLOWED_ORIGINS`, and `AI_TIMEOUT_MS` remain deployment configuration values.

## Database and authentication

No database or authentication change is included in this phase. Phase 2 will add authentication; Phase 3 will add PostgreSQL and migrations. The current cookie-scoped in-memory context is still only a bridge and is not a durable user account system.

## Risks and deployment implications

- The new Vite client must be built before production server startup so `dist/` exists.
- The Express server serves `dist/` when present and falls back to the original root page otherwise.
- The `/chat` and `/chat/reset` endpoints remain unchanged for compatibility.
- A later phase must add route-level ownership checks before any private data is persisted.

## Verification

- `npm run build`
- `npx tsc --noEmit`
- `npm test`

All passed in the isolated Phase 1 checkout before the GitHub commit.