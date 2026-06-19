import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { LEADERBOARD_SIZE } from '@/common/constants';

/** Query validation for GET /leaderboard. `limit` defaults to LEADERBOARD_SIZE. */
export class GetLeaderboardDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(LEADERBOARD_SIZE)
  limit?: number;

  /**
   * Optional scope filter (AC-10). Absent → overall/global board (default);
   * present → re-rank within that category. Unknown id yields an empty list.
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number;
}
