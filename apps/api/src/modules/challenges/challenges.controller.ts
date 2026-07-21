import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { parseOrThrow } from '../../common/validation';
import { UserId } from '../../common/user-id';
import { ChallengesService } from './challenges.service';

const attemptSchema = z.object({ code: z.string().min(1).max(30_000) });

@Controller('challenges')
export class ChallengesController {
  constructor(private readonly service: ChallengesService) {}

  @Get()
  async list() {
    return { challenges: await this.service.list() };
  }

  @Get('attempts')
  async attempts(@UserId() userId: string) {
    return { attempts: await this.service.latestAttempts(userId) };
  }

  @Post(':id/attempt')
  async attempt(@UserId() userId: string, @Param('id') id: string, @Body() body: unknown) {
    const { code } = parseOrThrow(attemptSchema, body);
    return this.service.submitAttempt(userId, id, code);
  }
}
