import {
  BASE_POINTS,
  QUESTION_TIME_LIMIT,
  TIME_BONUS_PER_SECOND,
  calculateScore,
  scoreAnswer,
} from './scoring';

describe('scoreAnswer', () => {
  it('awards base + time bonus for a correct answer', () => {
    expect(scoreAnswer({ correct: true, timeRemainingSeconds: 14 })).toBe(
      BASE_POINTS + 14 * TIME_BONUS_PER_SECOND,
    );
  });

  it('awards exactly the base points when answered with no time left', () => {
    expect(scoreAnswer({ correct: true, timeRemainingSeconds: 0 })).toBe(BASE_POINTS);
  });

  it('scores 0 for an incorrect answer regardless of time', () => {
    expect(scoreAnswer({ correct: false, timeRemainingSeconds: 20 })).toBe(0);
  });

  it('scores 0 for a timed-out (incorrect) answer', () => {
    expect(scoreAnswer({ correct: false, timeRemainingSeconds: 0 })).toBe(0);
  });

  it('clamps time remaining above the limit (no inflated bonus)', () => {
    const max = BASE_POINTS + QUESTION_TIME_LIMIT * TIME_BONUS_PER_SECOND;
    expect(scoreAnswer({ correct: true, timeRemainingSeconds: 999 })).toBe(max);
  });

  it('clamps negative time remaining to 0', () => {
    expect(scoreAnswer({ correct: true, timeRemainingSeconds: -5 })).toBe(BASE_POINTS);
  });

  it('caps a single correct answer at 300 points (AC max)', () => {
    expect(scoreAnswer({ correct: true, timeRemainingSeconds: QUESTION_TIME_LIMIT })).toBe(300);
  });
});

describe('calculateScore', () => {
  it('returns 0 for an empty answer set', () => {
    expect(calculateScore([])).toBe(0);
  });

  it('sums per-answer points across the game', () => {
    const score = calculateScore([
      { correct: true, timeRemainingSeconds: 20 }, // 300
      { correct: true, timeRemainingSeconds: 10 }, // 200
      { correct: false, timeRemainingSeconds: 5 }, // 0
    ]);
    expect(score).toBe(500);
  });

  it('rewards speed: more time remaining scores strictly higher (AC-5)', () => {
    const fast = calculateScore([{ correct: true, timeRemainingSeconds: 18 }]);
    const slow = calculateScore([{ correct: true, timeRemainingSeconds: 4 }]);
    expect(fast).toBeGreaterThan(slow);
  });
});
