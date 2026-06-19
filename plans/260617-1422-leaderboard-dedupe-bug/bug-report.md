# Bug Report — Leaderboard drops legitimate players (best-per-name)

| Field | Value |
| --- | --- |
| ID | QC-BUG-001 |
| Date | 2026-06-17 |
| Severity | HIGH (leaderboard correctness — legit players silently hidden) |
| Component | `apps/api` · `LeaderboardService` (`GET /leaderboard`) |
| Spec refs | AC-11 best-per-name · `docs/02 §2.4` · `docs/03 §3` (architecture impl note) |
| Status | Fixed (verified) |

## Summary
When one player has several high-scoring results, the leaderboard shows **fewer than the
top-N distinct players** — legitimate players who belong on the board are silently dropped.
The board should list each player **once** (their highest score), then fill up to N distinct
players.

## Reproduction
Results in the DB (any scope), with one repeat-heavy player:

| playerName | score | category |
| --- | --- | --- |
| Roman | 300 | Science |
| Roman | 250 | History |
| Mia   | 200 | Science |
| Sam   | 150 | Sports  |

Steps:
1. `GET /leaderboard?limit=2` (or open `/leaderboard` with a small board).
2. **Expected:** 2 rows — `Roman 300` (rank 1), `Mia 200` (rank 2). Each name once, at its best.
3. **Actual:** 1 row — `Roman 300` only. Mia (the legitimate #2 distinct player) is missing; the
   board is short.

Reproduced by unit test `leaderboard.service.spec.ts`:

```
✕ keeps the top-N distinct players even when one name owns the top raw rows
  Expected length: 2
  Received length: 1
  Received array:  [{ playerName: "Roman", score: 300, rank: 1, ... }]
```

## Root cause
`LeaderboardService.find` collapses to best-per-name **in memory** (keep first occurrence per
`playerName` from the score-desc / createdAt-asc ordering). A prior change added a DB-side
`take: limit` to the `findMany` query "to cap rows fetched":

```ts
// seeded in commit "perf(leaderboard): cap rows fetched in the DB query"
take: limit,            // ← truncates RAW rows before dedupe
```

Because the limit is applied **before** the dedupe, the query returns at most `limit` raw rows.
When one player owns those top raw rows (Roman's 300 and 250 fill both slots at `limit=2`), the
dedupe collapses them to a single row and there are no rows left for the next distinct players —
so Mia/Sam never reach the board. This is exactly the failure mode the architecture note warns
about: *"Do not apply `take: limit` before the dedupe."* (`docs/03 §3`).

## Fix
Remove the DB-side `take`; fetch the scoped rows ordered, dedupe to best-per-name, **then** stop
at `limit` distinct players (the existing in-memory `break` already caps the result). Slice
happens after the dedupe, never before.

```diff
       orderBy: [{ score: 'desc' }, { createdAt: 'asc' }],
-      // Cap rows fetched from the DB so we never page through the whole table.
-      take: limit,
       select: { ... },
```

(The in-memory loop already breaks once `board.length === limit`, so the top-N cap is preserved
while every distinct player is still considered.)

## Verification
- `npm test -w apps/api -- leaderboard.service` → **passes** after the fix (failed before).
- Full API suite green: `npm test -w apps/api`.
- Manual: `GET /leaderboard?limit=2` on the repro data now returns `Roman 300`, `Mia 200`.
- Repro no longer triggers.

## Notes / trade-offs
- For MVP scale fetching all scoped rows is fine. If the table grows large, a future optimisation
  is a SQL `GROUP BY playerName` (max score) at the DB level — but it must still produce the
  best-per-name set *before* applying the limit.
