/**
 * Lightweight client-side handoff between routes (Start → Quiz → Results).
 * Quiz state lives in the useQuiz hook during play; this only carries the
 * minimal setup/result payloads across navigations. A hard refresh clears it,
 * which is the intended "no resume in MVP" behavior (docs/02 §1).
 */
import type { Difficulty } from '@quizclash/shared';
import type { GameResult, Question } from './types';

const GAME_KEY = 'quizclash:game';
const RESULT_KEY = 'quizclash:result';
const NAME_KEY = 'quizclash:lastName';

export interface GameSetup {
  playerName: string;
  categoryId: number;
  categoryName: string;
  difficulty: Difficulty;
  questions: Question[];
}

export interface FinishedGame {
  result: GameResult;
  categoryName: string;
  /** True when the score could not be persisted (offline fallback). */
  saved: boolean;
}

function read<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable / quota — non-fatal, navigation guards handle the gap
  }
}

export const saveGameSetup = (setup: GameSetup) => write(GAME_KEY, setup);
export const loadGameSetup = () => read<GameSetup>(GAME_KEY);
export const clearGameSetup = () => window.sessionStorage.removeItem(GAME_KEY);

export const saveFinishedGame = (game: FinishedGame) => write(RESULT_KEY, game);
export const loadFinishedGame = () => read<FinishedGame>(RESULT_KEY);

/** Persisted across replays so the name pre-fills on the Start screen. */
export const saveLastName = (name: string) => write(NAME_KEY, name);
export const loadLastName = () => read<string>(NAME_KEY) ?? '';
