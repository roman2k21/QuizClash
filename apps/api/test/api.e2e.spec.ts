import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { PrismaService } from '@/prisma/prisma.service';

/**
 * Integration tests for the QuizClash API. Boots the full Nest app with the
 * same global ValidationPipe as production and hits the real (seeded) SQLite DB
 * via supertest. Run `npm run prisma:seed` first so categories/questions exist.
 *
 * Key contract checks: GET /questions never leaks correctIndex (AC-2),
 * POST /results grades server-side (AC-6), GET /leaderboard ordering (AC-7).
 */
describe('QuizClash API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
    );
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /categories', () => {
    it('returns [{id,name}] with no extra fields', async () => {
      const res = await request(app.getHttpServer()).get('/api/categories').expect(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(4);
      for (const c of res.body) {
        expect(Object.keys(c).sort()).toEqual(['id', 'name']);
      }
    });
  });

  describe('GET /questions', () => {
    let categoryId: number;

    beforeAll(async () => {
      const category = await prisma.category.findFirstOrThrow();
      categoryId = category.id;
    });

    it('never includes correctIndex in any item (AC-2)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/questions?categoryId=${categoryId}&difficulty=EASY`)
        .expect(200);

      expect(res.body.length).toBeGreaterThan(0);
      for (const q of res.body) {
        expect(q).not.toHaveProperty('correctIndex');
        expect(Object.keys(q).sort()).toEqual(
          ['categoryId', 'choices', 'difficulty', 'id', 'text'].sort(),
        );
        expect(Array.isArray(q.choices)).toBe(true);
        expect(q.choices).toHaveLength(4);
      }
    });

    it('respects the limit query param', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/questions?categoryId=${categoryId}&difficulty=EASY&limit=2`)
        .expect(200);
      expect(res.body.length).toBeLessThanOrEqual(2);
    });

    it('returns 400 for an invalid difficulty', async () => {
      await request(app.getHttpServer())
        .get(`/api/questions?categoryId=${categoryId}&difficulty=IMPOSSIBLE`)
        .expect(400);
    });

    it('returns 400 for a non-integer categoryId', async () => {
      await request(app.getHttpServer())
        .get('/api/questions?categoryId=abc&difficulty=EASY')
        .expect(400);
    });
  });

  describe('POST /results', () => {
    let categoryId: number;
    let questions: { id: number; correctIndex: number }[];

    beforeAll(async () => {
      const category = await prisma.category.findFirstOrThrow();
      categoryId = category.id;
      questions = await prisma.question.findMany({
        where: { categoryId, difficulty: 'EASY' },
        select: { id: true, correctIndex: true },
        take: 3,
      });
    });

    it('grades server-side: all-correct fast answers score 300 each (AC-6, AC-5)', async () => {
      const answers = questions.map((q) => ({
        questionId: q.id,
        choiceIndex: q.correctIndex,
        timeRemainingSeconds: 20,
      }));

      const res = await request(app.getHttpServer())
        .post('/api/results')
        .send({ playerName: 'Tester', categoryId, answers })
        .expect(201);

      expect(res.body).toMatchObject({
        playerName: 'Tester',
        correct: questions.length,
        total: questions.length,
        score: questions.length * 300,
      });
      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('createdAt');

      // breakdown mirrors the submitted answers in order, all correct (AC-9).
      expect(res.body.breakdown).toHaveLength(questions.length);
      res.body.breakdown.forEach((item: Record<string, unknown>, i: number) => {
        expect(item.questionId).toBe(questions[i].id);
        expect(item.correct).toBe(true);
        expect(item.yourChoiceIndex).toBe(questions[i].correctIndex);
        expect(item.timeRemainingSeconds).toBe(20);
        expect(item.correctIndex).toBe(questions[i].correctIndex);
        expect(item).toHaveProperty('text');
        expect(Array.isArray(item.choices)).toBe(true);
      });
    });

    it('breakdown reveals correctIndex for wrong and timed-out answers (AC-9)', async () => {
      const wrong = questions[0];
      const timedOut = questions[1];
      const wrongIndex = (wrong.correctIndex + 1) % 4;

      const res = await request(app.getHttpServer())
        .post('/api/results')
        .send({
          playerName: 'Reviewer',
          categoryId,
          answers: [
            { questionId: wrong.id, choiceIndex: wrongIndex, timeRemainingSeconds: 10 },
            { questionId: timedOut.id, choiceIndex: null, timeRemainingSeconds: 0 },
          ],
        })
        .expect(201);

      const [wrongRow, timeoutRow] = res.body.breakdown;
      expect(wrongRow).toMatchObject({
        questionId: wrong.id,
        yourChoiceIndex: wrongIndex,
        timeRemainingSeconds: 10,
        correctIndex: wrong.correctIndex,
        correct: false,
      });
      expect(timeoutRow).toMatchObject({
        questionId: timedOut.id,
        yourChoiceIndex: null,
        timeRemainingSeconds: 0,
        correctIndex: timedOut.correctIndex,
        correct: false,
      });
    });

    it('ignores a client-submitted score (no self-scoring)', async () => {
      const answers = questions.map((q) => ({
        questionId: q.id,
        choiceIndex: null,
        timeRemainingSeconds: 0,
      }));

      const res = await request(app.getHttpServer())
        .post('/api/results')
        // Deliberately send an unexpected `score` field — whitelist rejects it.
        .send({ playerName: 'Cheater', categoryId, score: 999999, answers })
        .expect(400); // forbidNonWhitelisted rejects the extra field

      expect(res.body.message).toBeDefined();
    });

    it('scores a wrong/timeout answer as 0', async () => {
      const target = questions[0];
      const wrongIndex = (target.correctIndex + 1) % 4;
      const res = await request(app.getHttpServer())
        .post('/api/results')
        .send({
          playerName: 'Misser',
          categoryId,
          answers: [{ questionId: target.id, choiceIndex: wrongIndex, timeRemainingSeconds: 20 }],
        })
        .expect(201);

      expect(res.body.correct).toBe(0);
      expect(res.body.score).toBe(0);
      expect(res.body.total).toBe(1);
    });

    it('rejects an empty playerName (400)', async () => {
      await request(app.getHttpServer())
        .post('/api/results')
        .send({
          playerName: '   ',
          categoryId,
          answers: [{ questionId: questions[0].id, choiceIndex: 0, timeRemainingSeconds: 5 }],
        })
        .expect(400);
    });

    it('rejects an unknown categoryId (400)', async () => {
      await request(app.getHttpServer())
        .post('/api/results')
        .send({
          playerName: 'Ghost',
          categoryId: 999999,
          answers: [{ questionId: questions[0].id, choiceIndex: 0, timeRemainingSeconds: 5 }],
        })
        .expect(400);
    });

    it('rejects an answer for a question not in the category (400)', async () => {
      // Valid category, but a questionId that does not belong to it — the grading
      // section must not score an answer against a foreign/non-existent question.
      const res = await request(app.getHttpServer())
        .post('/api/results')
        .send({
          playerName: 'Stray',
          categoryId,
          answers: [{ questionId: 999999, choiceIndex: 0, timeRemainingSeconds: 5 }],
        })
        .expect(400);

      expect(res.body.message).toMatch(/questionId/i);
    });
  });

  describe('GET /leaderboard', () => {
    let categoryId: number;

    beforeAll(async () => {
      const category = await prisma.category.findFirstOrThrow();
      categoryId = category.id;
      // Deterministic dataset for ordering assertions.
      await prisma.gameResult.deleteMany();
      const rows = [
        { playerName: 'Low', categoryId, score: 100, correct: 1, total: 3 },
        { playerName: 'TieEarly', categoryId, score: 300, correct: 3, total: 3 },
        { playerName: 'TieLate', categoryId, score: 300, correct: 3, total: 3 },
        { playerName: 'Mid', categoryId, score: 200, correct: 2, total: 3 },
      ];
      // Insert sequentially so createdAt strictly increases (tie-break).
      for (const row of rows) {
        await prisma.gameResult.create({ data: row });
      }
    });

    it('orders by score desc then earliest createdAt, with ranks (AC-7)', async () => {
      const res = await request(app.getHttpServer()).get('/api/leaderboard').expect(200);

      const names = res.body.map((r: { playerName: string }) => r.playerName);
      expect(names).toEqual(['TieEarly', 'TieLate', 'Mid', 'Low']);

      expect(res.body[0]).toMatchObject({ rank: 1, score: 300 });
      expect(res.body[3]).toMatchObject({ rank: 4, score: 100 });
      for (const r of res.body) {
        expect(Object.keys(r).sort()).toEqual(
          ['category', 'createdAt', 'playerName', 'rank', 'score'].sort(),
        );
      }
    });

    it('respects the limit query param', async () => {
      const res = await request(app.getHttpServer()).get('/api/leaderboard?limit=2').expect(200);
      expect(res.body).toHaveLength(2);
      expect(res.body.map((r: { playerName: string }) => r.playerName)).toEqual([
        'TieEarly',
        'TieLate',
      ]);
    });

    it('returns an empty array when there are no results (AC-8)', async () => {
      await prisma.gameResult.deleteMany();
      const res = await request(app.getHttpServer()).get('/api/leaderboard').expect(200);
      expect(res.body).toEqual([]);
    });

    it('rejects a limit above the top-N cap — no pagination beyond the board (400)', async () => {
      // The board is a top-LEADERBOARD_SIZE list; a larger limit is not allowed
      // (DTO @Max) — you cannot page past the cap.
      await request(app.getHttpServer()).get('/api/leaderboard?limit=11').expect(400);
      await request(app.getHttpServer()).get('/api/leaderboard?limit=50').expect(400);
    });
  });

  describe('GET /leaderboard?categoryId= (AC-10)', () => {
    let catA: { id: number };
    let catB: { id: number };

    beforeAll(async () => {
      const cats = await prisma.category.findMany({ take: 2, orderBy: { id: 'asc' } });
      [catA, catB] = cats;
      await prisma.gameResult.deleteMany();
      // catA: Alice 300 (earlier) > Bob 100; catB: Carol 200.
      await prisma.gameResult.create({
        data: { playerName: 'Alice', categoryId: catA.id, score: 300, correct: 3, total: 3 },
      });
      await prisma.gameResult.create({
        data: { playerName: 'Bob', categoryId: catA.id, score: 100, correct: 1, total: 3 },
      });
      await prisma.gameResult.create({
        data: { playerName: 'Carol', categoryId: catB.id, score: 200, correct: 2, total: 3 },
      });
    });

    it('scopes + re-ranks to a single category', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/leaderboard?categoryId=${catA.id}`)
        .expect(200);
      expect(res.body.map((r: { playerName: string }) => r.playerName)).toEqual(['Alice', 'Bob']);
      expect(res.body[0]).toMatchObject({ rank: 1, score: 300 });
      expect(res.body[1]).toMatchObject({ rank: 2, score: 100 });
    });

    it('omitting categoryId returns the unchanged global board', async () => {
      const res = await request(app.getHttpServer()).get('/api/leaderboard').expect(200);
      expect(res.body.map((r: { playerName: string }) => r.playerName)).toEqual([
        'Alice',
        'Carol',
        'Bob',
      ]);
    });

    it('an unknown categoryId yields an empty list', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/leaderboard?categoryId=999999')
        .expect(200);
      expect(res.body).toEqual([]);
    });

    it('rejects a non-numeric categoryId (400)', async () => {
      await request(app.getHttpServer()).get('/api/leaderboard?categoryId=abc').expect(400);
    });
  });

  describe('GET /leaderboard best-per-name (AC-11)', () => {
    let categoryId: number;

    beforeAll(async () => {
      const category = await prisma.category.findFirstOrThrow();
      categoryId = category.id;
      await prisma.gameResult.deleteMany();
      // Spammer plays three times; only the single highest (300) should show.
      for (const score of [300, 290, 280]) {
        await prisma.gameResult.create({
          data: { playerName: 'Spammer', categoryId, score, correct: 3, total: 3 },
        });
      }
      await prisma.gameResult.create({
        data: { playerName: 'Anna', categoryId, score: 100, correct: 1, total: 3 },
      });
      await prisma.gameResult.create({
        data: { playerName: 'Ben', categoryId, score: 50, correct: 1, total: 3 },
      });
    });

    it('lists each name once at its highest score', async () => {
      const res = await request(app.getHttpServer()).get('/api/leaderboard').expect(200);
      expect(res.body.map((r: { playerName: string }) => r.playerName)).toEqual([
        'Spammer',
        'Anna',
        'Ben',
      ]);
      expect(res.body[0]).toMatchObject({ rank: 1, score: 300 });
      expect(res.body.filter((r: { playerName: string }) => r.playerName === 'Spammer')).toHaveLength(
        1,
      );
    });

    it('dedupes BEFORE applying limit (one player cannot crowd the page)', async () => {
      const res = await request(app.getHttpServer()).get('/api/leaderboard?limit=2').expect(200);
      // If limit were applied before dedupe, Spammer's repeats would fill both
      // slots and Anna would vanish. Best-per-name keeps distinct names.
      expect(res.body.map((r: { playerName: string }) => r.playerName)).toEqual(['Spammer', 'Anna']);
    });
  });
});
