/**
 * Playful feedback quotes shown per question.
 *
 * Trust boundary: the quiz screen never knows correctness (correctIndex is
 * server-only, AC-2), so it may only ever ask for the `timeout` outcome. The
 * full tone-split (wrong / slow-correct / fast-correct) is derived from the
 * post-submit `breakdown` and shown in the Results answer review (AC-9).
 */
import type { BreakdownItem } from './types';

export type QuoteOutcome = 'timeout' | 'wrong' | 'slow-correct' | 'fast-correct';

/** A correct answer locked with this many seconds (or fewer) left counts as "slow". */
export const SLOW_CORRECT_THRESHOLD = 5;

const QUOTES: Record<QuoteOutcome, readonly string[]> = {
  timeout: [
    '⏳ Time waited for no one.',
    '💀 The clock won that round.',
    '🐌 Knowledge delayed, points denied.',
    '😵 Brain.exe stopped responding.',
    '🫠 The answer slipped away…',
  ],
  wrong: [
    '😅 Confidently incorrect.',
    '🎯 So close, yet so wrong.',
    '🤦 Bold choice. Wrong, but bold.',
    '🙃 Not quite — but you committed.',
  ],
  'slow-correct': [
    '😮‍💨 Cutting it close!',
    '🐢 Right answer, scenic route.',
    '⏱️ Correct — you just beat the buzzer.',
  ],
  'fast-correct': [
    '⚡ Lightning fast!',
    '🔥 Nailed it — and quick.',
    '🧠 Big brain energy.',
  ],
};

/** Derive the outcome for a reviewed question from its breakdown row. */
export function outcomeForBreakdown(item: BreakdownItem): QuoteOutcome {
  if (item.yourChoiceIndex === null) return 'timeout';
  if (!item.correct) return 'wrong';
  return item.timeRemainingSeconds <= SLOW_CORRECT_THRESHOLD ? 'slow-correct' : 'fast-correct';
}

/** Pick a random quote for the given outcome. */
export function quoteForOutcome(outcome: QuoteOutcome): string {
  const pool = QUOTES[outcome];
  return pool[Math.floor(Math.random() * pool.length)];
}
