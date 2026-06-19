/**
 * Fisher-Yates shuffle. Returns a new array; does not mutate the input.
 * Used to randomize question order each game (docs/02 §3) — choice order
 * is intentionally left untouched so correctIndex stays valid server-side.
 */
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
