import { Body, Controller, Delete, Get, HttpCode, Put } from '@nestjs/common';
import { profileSchema } from '@jobsherpa/shared';
import { parseOrThrow } from '../../common/validation';
import { UserId } from '../../common/user-id';
import { ProfileService } from './profile.service';

@Controller('profile')
export class ProfileController {
  constructor(private readonly service: ProfileService) {}

  @Get()
  async get(@UserId() userId: string) {
    return { profile: await this.service.get(userId) };
  }

  @Put()
  async upsert(@UserId() userId: string, @Body() body: unknown) {
    const input = parseOrThrow(profileSchema, body);
    return { profile: await this.service.upsert(userId, input) };
  }

  @Delete()
  @HttpCode(204)
  async delete(@UserId() userId: string) {
    await this.service.deleteAll(userId);
  }
}
