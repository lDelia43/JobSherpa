import { Module } from '@nestjs/common';
import { EmbeddingsService } from './embeddings.service';
import { MatchingController } from './matching.controller';
import { MatchingService } from './matching.service';

@Module({
  controllers: [MatchingController],
  providers: [MatchingService, EmbeddingsService],
  exports: [EmbeddingsService, MatchingService],
})
export class MatchingModule {}
