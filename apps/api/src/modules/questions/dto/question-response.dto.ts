import type { Difficulty } from '@quizclash/shared';

/**
 * Question shape sent to the client. Deliberately OMITS `correctIndex`
 * (AC-2) — the client must never see the answer before submitting.
 */
export interface QuestionResponseDto {
  id: number;
  categoryId: number;
  difficulty: Difficulty;
  text: string;
  choices: string[];
}
