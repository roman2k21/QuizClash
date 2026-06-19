import { LeaderboardService } from './leaderboard.service';
import { PrismaService } from '@/prisma/prisma.service';
import { LEADERBOARD_SIZE } from '@/common/constants';

/**
 * Best-per-name leaderboard (AC-11) must NOT drop legitimate players when one
 * name has several high results. Regression guard for the "dedupe after a
 * DB-side limit" bug: the limit has to be applied AFTER collapsing to one row
 * per player, never before.
 */
describe('LeaderboardService — best-per-name (AC-11)', () => {
  // Rows as the DB would return them: already ordered score desc, createdAt asc.
  const rows = [
    { playerName: 'Roman', score: 300, createdAt: new Date('2026-06-17T01:00:00Z'), categoryId: 1, category: { name: 'Science' } },
    { playerName: 'Roman', score: 250, createdAt: new Date('2026-06-17T02:00:00Z'), categoryId: 2, category: { name: 'History' } },
    { playerName: 'Mia', score: 200, createdAt: new Date('2026-06-17T03:00:00Z'), categoryId: 1, category: { name: 'Science' } },
    { playerName: 'Sam', score: 150, createdAt: new Date('2026-06-17T04:00:00Z'), categoryId: 3, category: { name: 'Sports' } },
  ];

  // Mock Prisma that faithfully honours `where.categoryId` and `take` (so a
  // limit pushed into the query genuinely truncates the rows the service sees).
  const prisma = {
    gameResult: {
      findMany: jest.fn(async (args: any) => {
        let data = rows;
        if (args?.where?.categoryId) {
          data = data.filter((r) => r.categoryId === args.where.categoryId);
        }
        if (typeof args?.take === 'number') {
          data = data.slice(0, args.take);
        }
        return data.map((r) => ({
          playerName: r.playerName,
          score: r.score,
          createdAt: r.createdAt,
          category: { name: r.category.name },
        }));
      }),
    },
  } as unknown as PrismaService;

  const service = new LeaderboardService(prisma);

  it('keeps the top-N distinct players even when one name owns the top raw rows', async () => {
    // limit=2 and Roman owns the top 2 raw rows. Correct behaviour: Roman (best)
    // then Mia. The bug (limit before dedupe) collapses to just Roman and drops Mia.
    const board = await service.find({ limit: 2 } as any);

    expect(board).toHaveLength(2);
    expect(board.map((b) => b.playerName)).toEqual(['Roman', 'Mia']);
    expect(board[0].score).toBe(300); // each name shown once, at its highest
    expect(board.map((b) => b.rank)).toEqual([1, 2]);
  });
});

/**
 * Top-N cap (no pagination): the board is a "top LEADERBOARD_SIZE" list, not a
 * full roster. With more distinct players than the cap, only the highest scorers
 * are returned and the rest are dropped — there is no offset/page to reach them.
 * Pins current intended behavior so a silent move to unbounded results (or a
 * regression in the cap) fails here. Rejection of limit>LEADERBOARD_SIZE (400)
 * is covered in the e2e suite, where the ValidationPipe runs.
 */
describe('LeaderboardService — top-N cap (no pagination)', () => {
  // 12 distinct players, already ordered score desc (120,110,…,10).
  const manyRows = Array.from({ length: 12 }, (_, i) => ({
    playerName: `Player${String(i + 1).padStart(2, '0')}`,
    score: 120 - i * 10,
    createdAt: new Date(2026, 5, 17, 0, i), // strictly increasing
    category: { name: 'Science' },
  }));

  const prisma = {
    gameResult: {
      findMany: jest.fn(async (args: { take?: number }) => {
        const data = typeof args?.take === 'number' ? manyRows.slice(0, args.take) : manyRows;
        return data.map((r) => ({
          playerName: r.playerName,
          score: r.score,
          createdAt: r.createdAt,
          category: { name: r.category.name },
        }));
      }),
    },
  } as unknown as PrismaService;

  const service = new LeaderboardService(prisma);

  it(`caps the default board at LEADERBOARD_SIZE (${LEADERBOARD_SIZE}) even with more players`, async () => {
    const board = await service.find({});

    expect(board).toHaveLength(LEADERBOARD_SIZE);
    // Only the top scorers; the two lowest (Player11=20, Player12=10) are dropped.
    expect(board[0].playerName).toBe('Player01');
    expect(board[LEADERBOARD_SIZE - 1].playerName).toBe(`Player${LEADERBOARD_SIZE}`);
    expect(board.map((b) => b.playerName)).not.toContain('Player11');
    expect(board.map((b) => b.playerName)).not.toContain('Player12');
    // Ranks are a contiguous 1..N within the returned page.
    expect(board.map((b) => b.rank)).toEqual(
      Array.from({ length: LEADERBOARD_SIZE }, (_, i) => i + 1),
    );
  });

  it('a smaller explicit limit returns just the top slice', async () => {
    const board = await service.find({ limit: 3 });
    expect(board.map((b) => b.playerName)).toEqual(['Player01', 'Player02', 'Player03']);
  });
});
