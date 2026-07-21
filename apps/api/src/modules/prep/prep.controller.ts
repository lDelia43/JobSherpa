import { Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { UserId } from '../../common/user-id';
import { PrepService } from './prep.service';

@Controller('prep')
export class PrepController {
  constructor(private readonly service: PrepService) {}

  @Get(':jobId')
  async get(@UserId() userId: string, @Param('jobId') jobId: string) {
    const prep = await this.service.getCached(userId, jobId);
    if (!prep) throw new NotFoundException('Todavía no generaste la prep para esta vacante');
    return prep;
  }

  @Post(':jobId')
  async generate(@UserId() userId: string, @Param('jobId') jobId: string) {
    return this.service.generate(userId, jobId);
  }
}
