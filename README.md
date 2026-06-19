# QuizClash 🎯

A fast, timed multiple-choice quiz game. Pick a category and difficulty, race a
20-second clock per question, and land on the leaderboard. Built as an npm
workspaces monorepo: a NestJS API (server-scored) + a Next.js web app, with a
shared types package and a Prisma/SQLite database.

```
apps/api        NestJS REST API   (port 3001, prefix /api)
apps/web        Next.js web app   (port 3000)
packages/shared Shared TS types + constants
prisma          schema, migrations, seed (SQLite)
```

## Run it (3 commands)

```bash
# 1. Install dependencies (run from the repo root)
npm install

# 2. Create the DB and seed it (36 questions, 4 categories x 3 difficulties)
npm run prisma:migrate   # applies migrations, creates dev.db
npm run prisma:seed      # idempotent: re-runnable any time

# 3. Start both apps (API :3001 + web :3000)
npm run dev
```

Then open <http://localhost:3000>.

> First-time setup: copy the env file before running migrations —
> `cp .env.example .env`. It must contain `DATABASE_URL="file:./dev.db"`.

### Ports & config

| What | Value |
| --- | --- |
| Web app | <http://localhost:3000> |
| API | <http://localhost:3001/api> |
| `NEXT_PUBLIC_API_URL` | defaults to `http://localhost:3001/api` (override to point the web app elsewhere) |
| `DATABASE_URL` | `file:./dev.db` (set in `.env`) |

## Testing

```bash
# Backend unit + integration tests (Jest + supertest) — 23 tests
npm run test -w apps/api

# End-to-end happy path (Playwright, Chromium)
npm run test:e2e
```

First E2E run only — install the browser once:

```bash
npx playwright install --with-deps chromium
```

The E2E suite boots the full stack itself (it seeds the DB, then runs
`npm run dev`) and waits on <http://localhost:3000> before testing. It plays a
complete game start-to-leaderboard and asserts that the `/api/questions`
response never leaks `correctIndex` (answers are graded server-side only).

## Quality gate (Definition of Done)

| Check | Command |
| --- | --- |
| Lint (both apps) | `npm run lint` |
| API tests | `npm run test -w apps/api` |
| E2E happy path | `npm run test:e2e` |
| Build (both apps) | `npm run build` |
