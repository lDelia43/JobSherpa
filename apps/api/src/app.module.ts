import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';
import { ProfileModule } from './modules/profile/profile.module';
import { IngestionModule } from './modules/ingestion/ingestion.module';
import { MatchingModule } from './modules/matching/matching.module';
import { AiProviderModule } from './modules/ai-provider/ai-provider.module';
import { PrepModule } from './modules/prep/prep.module';
import { GithubModule } from './modules/github/github.module';
import { ChallengesModule } from './modules/challenges/challenges.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }),
    ScheduleModule.forRoot(),
    PrismaModule,
    ProfileModule,
    IngestionModule,
    MatchingModule,
    AiProviderModule,
    PrepModule,
    GithubModule,
    ChallengesModule,
    AnalyticsModule,
  ],
})
export class AppModule {}
