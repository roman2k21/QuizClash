/**
 * API DTO shapes — mirror the documented contract in docs/03 §3.
 * `correctIndex` is intentionally absent from Question: it is server-only.
 */
import type { Difficulty } from '@quizclash/shared';

export interface Category {
  id: number;
  name: string;
}

export interface Question {
  id: number;
  categoryId: number;
  difficulty: Difficulty;
  text: string;
  /** Exactly 4 choices; correct index is never sent to the client. */
  choices: string[];
}

/** One captured answer per question shown — the client never self-scores. */
export interface SubmittedAnswer {
  questionId: number;
  /** null when the timer expired without a pick. */
  choiceIndex: number | null;
  timeRemainingSeconds: number;
}

export interface SubmitResultPayload {
  playerName: string;
  categoryId: number;
  answers: SubmittedAnswer[];
}

/**
 * One reviewed question from the POST /results response (AC-9). This is the
 * only place the client ever receives `correctIndex`, and only post-submit.
 */
export interface BreakdownItem {
  questionId: number;
  text: string;
  choices: string[];
  /** The player's pick; null when the question timed out / was unanswered. */
  yourChoiceIndex: number | null;
  /** Seconds left when the answer was locked (clamped, matches scoring). */
  timeRemainingSeconds: number;
  correctIndex: number;
  correct: boolean;
}

export interface GameResult {
  id: number;
  playerName: string;
  score: number;
  correct: number;
  total: number;
  createdAt: string;
  /** Per-question review; absent on the offline local-result fallback. */
  breakdown?: BreakdownItem[];
}

export interface LeaderboardEntry {
  rank: number;
  playerName: string;
  score: number;
  category: string;
  createdAt: string;
}
