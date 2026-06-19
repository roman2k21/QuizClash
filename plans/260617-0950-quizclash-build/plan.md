# QuizClash — Build Plan (agent-team takumi)

> **Code root:** `Day3/Roman/`. **Specs (source of truth):** `Day2/Roman/docs/` + `Day2/Roman/spec.md`.
> **GitHub issues:** Epic #131 → QC-1…QC-8 (#132–#140). Commits reference issue numbers.

## Strategy

Greenfield monorepo at `Day3/Roman/`. Phases are scaffold-gated → 3 waves, no git worktrees
(ownership disjoint: `apps/api` vs `apps/web`; P0 installs all deps).

| Wave | Task | Owner | GitHub issues | Blocked by |
| --- | --- | --- | --- | --- |
| 1 | Scaffold + schema + migration | scaffold-dev | #132 (schema part) | — |
| 2 | Backend: seed/endpoints/scoring/submit | backend-dev | #132 seed, #133, #134/#136/#137/#138/#139 (BE) | Wave 1 |
| 2 | Frontend: Start/Quiz/Results/Leaderboard | frontend-dev | #134/#136/#138/#139 (FE) | Wave 1 |
| 3 | E2E + DoD + review | tester | #140 | Wave 2 |

Wave-2 devs run in parallel on disjoint dirs. Frontend builds against documented API
contracts (docs/03 §3) and wires to the live API at integration.

## File Ownership (no overlap)

- scaffold-dev: ALL under `Day3/Roman/` (foundation only; commits, then exits)
- backend-dev: `Day3/Roman/apps/api/**`, `Day3/Roman/prisma/seed.ts`
- frontend-dev: `Day3/Roman/apps/web/**`
- tester: `**/*.spec.ts`, `**/*.e2e.ts`, `Day3/Roman/e2e/**`, `Day3/Roman/README.md`

## Acceptance Criteria (spec.md §5 / docs/02 §5)

AC-1 start gating · AC-2 4 choices + no correctIndex leak · AC-3 lock-on-answer ·
AC-4 timeout=0pts · AC-5 speed bonus (more time → strictly higher) · AC-6 server-scored persist ·
AC-7 leaderboard order/limit · AC-8 empty state.

## Status

- [ ] Wave 1 — Scaffold (#132 schema)
- [ ] Wave 2 — Backend (#132 seed, #133, BE of #134/#136/#137/#138/#139)
- [ ] Wave 2 — Frontend (FE of #134/#136/#138/#139)
- [ ] Wave 3 — E2E + DoD (#140)
