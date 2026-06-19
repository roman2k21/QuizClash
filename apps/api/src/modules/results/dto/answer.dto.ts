import { IsInt, Min, ValidateIf } from 'class-validator';

/**
 * One submitted answer (one per question shown).
 * `choiceIndex` is null on timeout/no-pick (graded as wrong, 0 pts).
 * `timeRemainingSeconds` is trusted-but-clamped server-side (the documented
 * client-trusted-timer trade-off, docs/02 §4).
 */
export class AnswerDto {
  @IsInt()
  @Min(1)
  questionId!: number;

  // Allow null explicitly; when present it must be an int in 0..3.
  @ValidateIf((_object, value) => value !== null)
  @IsInt()
  @Min(0)
  choiceIndex!: number | null;

  @IsInt()
  timeRemainingSeconds!: number;
}
