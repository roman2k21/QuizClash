import { Body, Controller, Post } from '@nestjs/common';
import { ResultsService } from './results.service';
import { SubmitResultDto } from './dto/submit-result.dto';
import { ResultResponseDto } from './dto/result-response.dto';

@Controller('results')
export class ResultsController {
  constructor(private readonly resultsService: ResultsService) {}

  /** POST /results → 201 {id,playerName,score,correct,total,createdAt} (AC-6). */
  @Post()
  submit(@Body() dto: SubmitResultDto): Promise<ResultResponseDto> {
    return this.resultsService.submit(dto);
  }
}
