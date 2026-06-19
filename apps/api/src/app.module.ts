import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { QuestionsModule } from './modules/questions/questions.module';
import { ResultsModule } from './modules/results/results.module';
import { LeaderboardModule } from './modules/leaderboard/leaderboard.module';

/**
 * Root application module. PrismaModule is global; feature modules expose the
 * categories, questions, results, and leaderboard endpoints.
 */
@Module({
  imports: [
    PrismaModule,
    CategoriesModule,
    QuestionsModule,
    ResultsModule,
    LeaderboardModule,
  ],
})
export class AppModule {}
