/**
 * Shared difficulty union — keeps web and api in sync.
 * SQLite has no enums, so `difficulty` is persisted as a validated String.
 */
export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

/** Runtime guard usable by DTO validation and the seed. */
export function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === 'string' && (DIFFICULTIES as readonly string[]).includes(value);
}
