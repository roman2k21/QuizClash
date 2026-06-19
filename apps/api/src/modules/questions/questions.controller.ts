import { Controller, Get, Query } from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { GetQuestionsDto } from './dto/get-questions.dto';
import { QuestionResponseDto } from './dto/question-response.dto';

@Controller('questions')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  /**
   * GET /questions?categoryId&difficulty&limit
   * 400 on bad difficulty / non-int categoryId (validated by GetQuestionsDto).
   * Payload omits correctIndex (AC-2).
   */
  @Get()
  find(@Query() query: GetQuestionsDto): Promise<QuestionResponseDto[]> {
    return this.questionsService.find(query);
  }
}
