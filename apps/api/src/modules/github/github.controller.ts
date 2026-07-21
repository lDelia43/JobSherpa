import { Body, Controller, Get, Post } from '@nestjs/common';
import { z } from 'zod';
import { parseOrThrow } from '../../common/validation';
import { UserId } from '../../common/user-id';
import { GithubService } from './github.service';

const analyzeSchema = z.object({ username: z.string().min(1).max(120) });

@Controller('github')
export class GithubController {
  constructor(private readonly service: GithubService) {}

  @Post('analyze')
  async analyze(@UserId() userId: string, @Body() body: unknown) {
    const { username } = parseOrThrow(analyzeSchema, body);
    return this.service.analyze(userId, username);
  }

  @Get('signal')
  async signal(@UserId() userId: string) {
    return { signal: await this.service.getSignal(userId) };
  }
}
