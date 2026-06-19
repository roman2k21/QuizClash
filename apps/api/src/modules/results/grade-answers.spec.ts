import { gradeAnswers, type GradableQuestion } from './grade-answers';
import { AnswerDto } from './dto/answer.dto';
import { BASE_POINTS, QUESTION_TIME_LIMIT, calculateScore } from '@/common/scoring';

/**
 * Unit tests for the pure grading helper extracted from ResultsService.submit
 * (refactor 20cdb16). Pins the server-side grading contract (AC-6/AC-9) without
 * a DB so a regression in correctness, clamping, breakdown order, or the
 * unknown-question guard fails fast here rather than only in the seeded e2e.
 */
describe('gradeAnswers', () => {
  // Two stub questions; correctIndex stays server-side (never sent to client).
  const questions: GradableQuestion[] = [
    { id: 1, text: 'Q1', choices: ['a', 'b', 'c', 'd'], correctIndex: 2 },
    { id: 2, text: 'Q2', choices: ['w', 'x', 'y', 'z'], correctIndex: 0 },
  ];
  const questionById = new Map(questions.map((q) => [q.id, q]));

  const answer = (over: Partial<AnswerDto> & { questionId: number }): AnswerDto => ({
    choiceIndex: null,
    timeRemainingSeconds: 0,
    ...over,
  });

  describe('happy path', () => {
    it('marks a matching choice correct and keeps an in-range timer unchanged', () => {
      const result = gradeAnswers(
        [answer({ questionId: 1, choiceIndex: 2, timeRemainingSeconds: 14 })],
        questionById,
      );

      expect(result.correct).toBe(1);
      expect(result.total).toBe(1);
      expect(result.graded).toEqual([{ correct: true, timeRemainingSeconds: 14 }]);
      // Score derived from the graded output stays the documented formula.
      expect(calculateScore(result.graded)).toBe(BASE_POINTS + 14 * 10);
    });

    it('builds the breakdown in submission order, revealing correctIndex (AC-9)', () => {
      const result = gradeAnswers(
        [
          answer({ questionId: 2, choiceIndex: 0, timeRemainingSeconds: 5 }),
          answer({ questionId: 1, choiceIndex: 1, timeRemainingSeconds: 9 }),
        ],
        questionById,
      );

      expect(result.breakdown.map((b) => b.questionId)).toEqual([2, 1]);
      expect(result.breakdown[0]).toEqual({
        questionId: 2,
        text: 'Q2',
        choices: ['w', 'x', 'y', 'z'],
        yourChoiceIndex: 0,
        timeRemainingSeconds: 5,
        correctIndex: 0,
        correct: true,
      });
      expect(result.breakdown[1]).toMatchObject({
        yourChoiceIndex: 1,
        correctIndex: 2,
        correct: false,
      });
    });
  });

  describe('edge cases', () => {
    it('treats a null choice (timeout) as wrong with 0 score', () => {
      const result = gradeAnswers(
        [answer({ questionId: 1, choiceIndex: null, timeRemainingSeconds: 0 })],
        questionById,
      );

      expect(result.correct).toBe(0);
      expect(result.breakdown[0]).toMatchObject({ yourChoiceIndex: null, correct: false });
      expect(calculateScore(result.graded)).toBe(0);
    });

    it('clamps an over-limit timer so the bonus cannot be inflated (caps at 300)', () => {
      const result = gradeAnswers(
        [answer({ questionId: 1, choiceIndex: 2, timeRemainingSeconds: 999 })],
        questionById,
      );

      expect(result.graded[0].timeRemainingSeconds).toBe(QUESTION_TIME_LIMIT);
      expect(result.breakdown[0].timeRemainingSeconds).toBe(QUESTION_TIME_LIMIT);
      expect(calculateScore(result.graded)).toBe(300);
    });

    it('clamps a negative timer up to 0', () => {
      const result = gradeAnswers(
        [answer({ questionId: 1, choiceIndex: 2, timeRemainingSeconds: -5 })],
        questionById,
      );

      expect(result.graded[0].timeRemainingSeconds).toBe(0);
      expect(calculateScore(result.graded)).toBe(BASE_POINTS);
    });

    it('returns zeroed totals for an empty submission', () => {
      const result = gradeAnswers([], questionById);

      expect(result).toEqual({ graded: [], breakdown: [], correct: 0, total: 0 });
    });
  });

  describe('error states', () => {
    it('throws on an answer referencing a question not in the map', () => {
      expect(() =>
        gradeAnswers(
          [answer({ questionId: 999, choiceIndex: 0, timeRemainingSeconds: 5 })],
          questionById,
        ),
      ).toThrow(/unknown questionId: 999/i);
    });
  });
});
