import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { LEADERBOARD_SIZE } from '@/common/constants';
import { GetLeaderboardDto } from './dto/get-leaderboard.dto';
import { LeaderboardEntryDto } from './dto/leaderboard-entry.dto';

@Injectable()
export class LeaderboardService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Top results ordered by score desc, ties broken by earliest createdAt
   * (AC-7), limited to `limit` (default/max LEADERBOARD_SIZE). Returns the
   * empty array when there are no results (AC-8 empty state handled client-side).
   *
   * When `categoryId` is given, scopes to that category and re-ranks 1..N
   * within it (AC-10); absent → the unchanged overall/global board.
   *
   * Best-per-name (AC-11): each playerName appears once, at its highest score
   * within the scope (ties → earliest createdAt). SQLite/Prisma has no portable
   * DISTINCT ON, so we fetch the scoped rows already ordered and keep the first
   * occurrence per name (= its best by that ordering), then slice the top N.
   * Dedupe happens BEFORE the slice so one player's repeats can't crowd the page.
   */
  async find(query: GetLeaderboardDto): Promise<LeaderboardEntryDto[]> {
    const limit = query.limit ?? LEADERBOARD_SIZE;

    const results = await this.prisma.gameResult.findMany({
      where: query.categoryId ? { categoryId: query.categoryId } : undefined,
      orderBy: [{ score: 'desc' }, { createdAt: 'asc' }],
      // NOTE: no DB-side `take` here — best-per-name dedupe must see every scoped
      // row first, otherwise one player's repeats crowd out other players. The
      // in-memory loop below caps the result at `limit` distinct players.
      select: {
        playerName: true,
        score: true,
        createdAt: true,
        category: { select: { name: true } },
      },
    });

    const seen = new Set<string>();
    const board: LeaderboardEntryDto[] = [];
    for (const r of results) {
      if (seen.has(r.playerName)) continue;
      seen.add(r.playerName);
      board.push({
        rank: board.length + 1,
        playerName: r.playerName,
        score: r.score,
        category: r.category.name,
        createdAt: r.createdAt,
      });
      if (board.length === limit) break;
    }

    return board;
  }
}
