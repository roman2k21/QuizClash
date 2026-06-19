/**
 * Authoritative scoring helper (AC-5, QC-2 / #133).
 *
 * Pure: no Nest/DB imports. The server is the single source of truth for
 * score — the client submits raw answers and never self-scores.
 *
 * Per question: `correct ? BASE_POINTS + clamp(timeRemainingSeconds, 0, QUESTION_TIME_LIMIT) * TIME_BONUS_PER_SECOND : 0`.
 * Final score is the sum across all questions.
 */

/** Fixed 20s timer for all difficulties (docs/02 §4). */
export const QUESTION_TIME_LIMIT = 20;
/** Points awarded for a correct answer before the speed bonus. */
export const BASE_POINTS = 100;
/** Bonus points per whole second of time remaining. */
export const TIME_BONUS_PER_SECOND = 10;

export interface GradedAnswer {
  /** Whether the player's choice matched the question's correctIndex. */
  correct: boolean;
  /** Seconds left on the timer when the answer was locked (pre-clamp). */
  timeRemainingSeconds: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * Clamp a trusted-but-client-reported timer value to [0, QUESTION_TIME_LIMIT].
 * Single source of truth for the timer trust boundary — both the score formula
 * and the grading/breakdown path use this so the rule cannot drift.
 */
export const clampTimeRemaining = (timeRemainingSeconds: number): number =>
  clamp(timeRemainingSeconds, 0, QUESTION_TIME_LIMIT);

/**
 * Points for a single answer. Incorrect/timed-out answers score 0.
 * `timeRemainingSeconds` is clamped to [0, QUESTION_TIME_LIMIT] so a client
 * cannot inflate the bonus by reporting an out-of-range timer value.
 */
export function scoreAnswer(answer: GradedAnswer): number {
  if (!answer.correct) {
    return 0;
  }
  const seconds = clampTimeRemaining(answer.timeRemainingSeconds);
  return BASE_POINTS + seconds * TIME_BONUS_PER_SECOND;
}

/** Sum of per-answer points across the whole game. */
export function calculateScore(answers: GradedAnswer[]): number {
  return answers.reduce((total, answer) => total + scoreAnswer(answer), 0);
}
