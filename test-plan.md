# QuizClash — Test Plan

> Quality loop on the Day-3 MVP (timed trivia + leaderboard). Scope: the
> server-authoritative API (`apps/api`) and its pure game logic. Frontend hooks
> are covered by the existing Playwright happy-path E2E.

## 1. Acceptance criteria under test

| AC | Statement | Source of truth |
| --- | --- | --- |
| AC-2 | `GET /questions` never leaks `correctIndex`; choices are a 4-string array | `questions.service.ts` |
| AC-5 | Score = `BASE_POINTS(100) + clamp(timeRemaining,0,20) * 10` per correct answer; max 300/Q | `scoring.ts` |
| AC-6 | Server grades; client never self-scores (extra `score` field rejected) | `results.service.ts` |
| AC-7 | Leaderboard ordered by score desc, ties broken by earliest `createdAt`, ranked 1..N | `leaderboard.service.ts` |
| AC-8 | Empty leaderboard returns `[]` | `leaderboard.service.ts` |
| AC-9 | `POST /results` returns a per-question `breakdown` in submission order, revealing `correctIndex` | `results.service.ts` |
| AC-10 | `?categoryId=` scopes and re-ranks within one category | `leaderboard.service.ts` |
| AC-11 | Best-per-name: each player appears once at their highest score; dedupe BEFORE limit | `leaderboard.service.ts` |

## 2. What to test

### Happy path
- Correct answer with time left → `BASE_POINTS + seconds*10` (AC-5).
- Full game grades server-side: all-correct fast answers → 300 each (AC-5/AC-6).
- `breakdown` mirrors submitted answers in order, all `correct: true` (AC-9).
- Leaderboard returns top-N ordered, ranks sequential (AC-7).
- `GET /questions` returns shuffled questions, exactly the public fields (AC-2).

### Edge cases
- `timeRemainingSeconds = 0` (buzzer-beater) → exactly `BASE_POINTS`.
- `timeRemainingSeconds > 20` → clamped, no inflated bonus (caps at 300).
- `timeRemainingSeconds < 0` → clamped to 0.
- `choiceIndex = null` (timeout) → 0 points, `correct: false`, breakdown row present.
- Empty answer set → score 0 (`calculateScore([]) === 0`).
- Score ties → earliest `createdAt` wins the higher rank (AC-7).
- One player with several high scores + `limit` → distinct names preserved (AC-11).
- Empty results → `[]` (AC-8); unknown `categoryId` filter → `[]` (AC-10).
- **More distinct players than the cap** → board returns exactly `LEADERBOARD_SIZE`
  (top scorers only); the rest are dropped. The board is a **top-N list, not a
  paginated roster** — there is no `offset`/`page`, and `limit > LEADERBOARD_SIZE`
  is rejected with `400` (DTO `@Max`).

### Error states
- Unknown `categoryId` on submit → `400`.
- Submitted `questionId` not in the category → `400`.
- Empty / whitespace `playerName` → `400`.
- Invalid `difficulty` enum on `GET /questions` → `400`.
- Non-integer `categoryId` query param → `400`.

### Security / trust boundary
- `correctIndex` never present in any `GET /questions` item (AC-2).
- Client-submitted `score` field rejected by validation whitelist (AC-6, no self-scoring).
- Out-of-range / negative timer values cannot inflate the score (server re-clamps).

### Frontend / E2E (UI behavior, Playwright)
Browser-level cases driven against the real app — complement the API checks above.
- **Full happy path** — start → name → category + difficulty → answer every
  question → Results (score + correct/total + answer review) → Leaderboard
  (player row present); also asserts the AC-2 no-leak contract on the wire payload.
- **Start-screen validation** — `Start Game` stays disabled until name + category
  + difficulty are all chosen; enables only when the form is valid.
- **Leaderboard scope chips (AC-10, UI)** — `All` is the default active scope;
  selecting a category flips `aria-pressed` and re-scopes the board.

## 3. Test layers

| Layer | Runner | Files | DB needed |
| --- | --- | --- | --- |
| Unit (pure logic) | Jest | `scoring.spec.ts`, `leaderboard.service.spec.ts` (mock Prisma), **new** `grade-answers.spec.ts` | No |
| Integration (HTTP contract) | Jest + supertest | `test/api.e2e.spec.ts` | Yes (seeded) |
| E2E (full flow) | Playwright | `apps/web/e2e/happy-path.spec.ts`, **new** `start-and-leaderboard.spec.ts` (start-screen validation + leaderboard scope AC-10) | Yes (boots stack) |

## 4. Coverage target

- **Target: ≥ 90% line coverage on `src/common/` and `src/modules/**/*.service.ts`** —
  the pure game logic and grading are the correctness-critical paths and carry no
  framework boilerplate, so they should be near-fully covered.
- Controllers/DTOs/modules are thin wrappers — covered transitively by the e2e
  contract tests; no explicit line-coverage floor.
- Coverage captured before vs. after via `npm run test:cov -w apps/api`
  (see review notes / commit for the before→after numbers).

## 5. Regression guard for the refactor

The flagged refactor (extracting pure grading out of `ResultsService.submit`) must
not change behavior. Verification:
1. New `grade-answers.spec.ts` pins happy/edge/error outcomes of the extracted helper.
2. Temporarily break the helper (e.g. drop the clamp, or flip the null-choice rule)
   and confirm the new tests **fail** — proving they guard real behavior.
3. Existing `api.e2e.spec.ts` POST /results cases must stay green (same wire behavior).
