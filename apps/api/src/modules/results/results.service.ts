import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { calculateScore } from '@/common/scoring';
import { SubmitResultDto } from './dto/submit-result.dto';
import { ResultResponseDto } from './dto/result-response.dto';
import { gradeAnswers, type GradableQuestion } from './grade-answers';

@Injectable()
export class ResultsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Grades a submission server-side (AC-6) and persists a GameResult.
   * The client never sends a score — the server looks up each question's
   * correctIndex, treats a null/mismatched choice as wrong (0 pts), clamps
   * the trusted timer value, and derives total/correct/score itself.
   */
  async submit(dto: SubmitResultDto): Promise<ResultResponseDto> {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new BadRequestException(`Unknown categoryId: ${dto.categoryId}`);
    }

    const questionIds = dto.answers.map((a) => a.questionId);
    const questions = await this.prisma.question.findMany({
      where: { id: { in: questionIds }, categoryId: dto.categoryId },
      select: { id: true, text: true, choices: true, correctIndex: true },
    });
    const questionById = new Map<number, GradableQuestion>(
      questions.map((q) => [q.id, { ...q, choices: q.choices as string[] }]),
    );

    // Every submitted answer must reference a real question in this category.
    const unknown = questionIds.filter((id) => !questionById.has(id));
    if (unknown.length > 0) {
      throw new BadRequestException(`Unknown questionId(s) for category: ${unknown.join(', ')}`);
    }

    // Grade server-side and build the per-question review (AC-6/AC-9).
    const { graded, breakdown, correct, total } = gradeAnswers(dto.answers, questionById);
    const score = calculateScore(graded);

    const result = await this.prisma.gameResult.create({
      data: {
        playerName: dto.playerName,
        categoryId: dto.categoryId,
        score,
        correct,
        total,
      },
      select: {
        id: true,
        playerName: true,
        score: true,
        correct: true,
        total: true,
        createdAt: true,
      },
    });

    return { ...result, breakdown };
  }
}
