import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { QUESTIONS_PER_GAME } from '@/common/constants';
import { parseChoices } from '@/common/choices';
import { shuffle } from '@/common/shuffle';
import { GetQuestionsDto } from './dto/get-questions.dto';
import { QuestionResponseDto } from './dto/question-response.dto';

@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Questions for a (category, difficulty), shuffled in order, limited to
   * `limit` (default/max QUESTIONS_PER_GAME), with `correctIndex` STRIPPED
   * from the payload (AC-2). Choice order is preserved.
   */
  async find(query: GetQuestionsDto): Promise<QuestionResponseDto[]> {
    const limit = query.limit ?? QUESTIONS_PER_GAME;

    const questions = await this.prisma.question.findMany({
      where: { categoryId: query.categoryId, difficulty: query.difficulty },
      select: {
        id: true,
        categoryId: true,
        difficulty: true,
        text: true,
        choices: true,
        // correctIndex intentionally NOT selected — never leaves the server.
      },
    });

    return shuffle(questions)
      .slice(0, limit)
      .map((q) => ({
        id: q.id,
        categoryId: q.categoryId,
        difficulty: query.difficulty,
        text: q.text,
        choices: parseChoices(q.choices),
      }));
  }
}
