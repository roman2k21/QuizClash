import { Controller, Get, Query } from '@nestjs/common';
import { LeaderboardService } from './leaderboard.service';
import { GetLeaderboardDto } from './dto/get-leaderboard.dto';
import { LeaderboardEntryDto } from './dto/leaderboard-entry.dto';

@Controller('leaderboard')
export class LeaderboardController {
  constructor(private readonly leaderboardService: LeaderboardService) {}

  /** GET /leaderboard?limit=10&categoryId=3 → ranked rows, score desc, tie
   *  earliest (AC-7); optional categoryId scopes + re-ranks the board (AC-10). */
  @Get()
  find(@Query() query: GetLeaderboardDto): Promise<LeaderboardEntryDto[]> {
    return this.leaderboardService.find(query);
  }
}
