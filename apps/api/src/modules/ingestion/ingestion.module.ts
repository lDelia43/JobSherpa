import { Module } from '@nestjs/common';
import { MatchingModule } from '../matching/matching.module';
import { IngestionController } from './ingestion.controller';
import { IngestionService } from './ingestion.service';

@Module({
  imports: [MatchingModule],
  controllers: [IngestionController],
  providers: [IngestionService],
})
export class IngestionModule {}
