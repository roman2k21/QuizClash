import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { QUESTIONS_PER_GAME } from '@/common/constants';
import { AnswerDto } from './answer.dto';

/**
 * POST /results body (AC-6). The client submits raw answers only — it never
 * sends a score. The server grades using each question's correctIndex.
 */
export class SubmitResultDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Length(1, 20, { message: 'playerName must be 1-20 characters after trimming' })
  playerName!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(QUESTIONS_PER_GAME)
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  answers!: AnswerDto[];
}
