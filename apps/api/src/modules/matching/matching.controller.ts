import { Controller, Get, Param, Query } from '@nestjs/common';
import { matchFiltersSchema } from '@jobsherpa/shared';
import { parseOrThrow } from '../../common/validation';
import { UserId } from '../../common/user-id';
import { MatchingService } from './matching.service';

@Controller('matches')
export class MatchingController {
  constructor(private readonly service: MatchingService) {}

  @Get()
  async list(@UserId() userId: string, @Query() query: Record<string, string>) {
    const filters = parseOrThrow(matchFiltersSchema, {
      remote: query.remote ?? 'all',
      seniority: query.seniority ?? 'all',
    });
    return this.service.getMatches(userId, filters);
  }

  @Get(':jobId')
  async detail(@UserId() userId: string, @Param('jobId') jobId: string) {
    return this.service.getMatch(userId, jobId);
  }
}
