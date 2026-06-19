/**
 * One reviewed question in the POST /results response (AC-9).
 * This is the ONLY place `correctIndex` is ever exposed, and only
 * post-submit — GET /questions still strips it (no-leak rule unchanged).
 */
export interface BreakdownItemDto {
  questionId: number;
  text: string;
  choices: string[];
  /** Echoes the submitted choiceIndex; null = timed out / unanswered. */
  yourChoiceIndex: number | null;
  /** Seconds left when locked, clamped to [0, QUESTION_TIME_LIMIT] (matches scoring). */
  timeRemainingSeconds: number;
  correctIndex: number;
  correct: boolean;
}

/** Response for POST /results — server-computed score plus answer-review breakdown. */
export interface ResultResponseDto {
  id: number;
  playerName: string;
  score: number;
  correct: number;
  total: number;
  createdAt: Date;
  /** Per-question review, in the same order as the submitted answers (AC-9). */
  breakdown: BreakdownItemDto[];
}
