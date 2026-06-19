import { clampTimeRemaining, type GradedAnswer } from '@/common/scoring';
import { AnswerDto } from './dto/answer.dto';
import { BreakdownItemDto } from './dto/result-response.dto';

/** Minimal question shape the grader needs (correctIndex stays server-side). */
export interface GradableQuestion {
  id: number;
  text: string;
  choices: string[];
  correctIndex: number;
}

export interface GradingResult {
  /** Per-answer correctness + clamped time, fed to the scorer. */
  graded: GradedAnswer[];
  /** Per-question review in submission order (AC-9). */
  breakdown: BreakdownItemDto[];
  /** Count of correct answers. */
  correct: number;
  /** Total answers submitted. */
  total: number;
}

/**
 * Pure server-side grading (AC-6/AC-9), extracted from ResultsService.submit so
 * it can be unit-tested without Prisma/Nest. For each submitted answer it
 * compares the choice to the question's correctIndex (null/mismatch = wrong),
 * clamps the trusted timer via the shared {@link clampTimeRemaining}, and builds
 * the review breakdown. Throws if an answer references a question missing from
 * `questionById` — the caller validates question membership first, so this is a
 * loud guard rather than an expected path.
 */
export function gradeAnswers(
  answers: AnswerDto[],
  questionById: Map<number, GradableQuestion>,
): GradingResult {
  const graded: GradedAnswer[] = [];
  const breakdown: BreakdownItemDto[] = [];

  for (const answer of answers) {
    const question = questionById.get(answer.questionId);
    if (!question) {
      throw new Error(`Cannot grade unknown questionId: ${answer.questionId}`);
    }

    const correct = answer.choiceIndex !== null && answer.choiceIndex === question.correctIndex;
    const timeRemainingSeconds = clampTimeRemaining(answer.timeRemainingSeconds);

    graded.push({ correct, timeRemainingSeconds });
    breakdown.push({
      questionId: question.id,
      text: question.text,
      choices: question.choices,
      yourChoiceIndex: answer.choiceIndex,
      timeRemainingSeconds,
      correctIndex: question.correctIndex,
      correct,
    });
  }

  return {
    graded,
    breakdown,
    correct: graded.filter((g) => g.correct).length,
    total: answers.length,
  };
}
