import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { DIFFICULTIES, type Difficulty } from '@quizclash/shared';
import { QUESTIONS_PER_GAME } from '@/common/constants';

/**
 * Query validation for GET /questions. Values arrive as strings, so
 * `@Type(() => Number)` coerces before the numeric validators run
 * (global ValidationPipe has `transform: true`).
 */
export class GetQuestionsDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId!: number;

  @IsIn(DIFFICULTIES, { message: `difficulty must be one of: ${DIFFICULTIES.join(', ')}` })
  difficulty!: Difficulty;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(QUESTIONS_PER_GAME)
  limit?: number;
}
