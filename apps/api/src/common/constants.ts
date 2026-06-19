/**
 * Centralized game constants (docs/03 §6) — no magic numbers in services.
 * QUESTION_TIME_LIMIT lives in scoring.ts since it bounds the time-bonus clamp.
 */

/** Max questions served per game; fewer are returned if a bucket has fewer. */
export const QUESTIONS_PER_GAME = 10;
/** Default and max rows returned by the leaderboard. */
export const LEADERBOARD_SIZE = 10;
