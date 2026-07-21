import { Body, Controller, Delete, Get, HttpCode, Put } from '@nestjs/common';
import { aiConfigInputSchema } from '@jobsherpa/shared';
import { parseOrThrow } from '../../common/validation';
import { UserId } from '../../common/user-id';
import { AiProviderService } from './ai-provider.service';

@Controller('ai-config')
export class AiProviderController {
  constructor(private readonly service: AiProviderService) {}

  /** Nunca devuelve la key: solo provider, hasKey y un hint de 4 caracteres. */
  @Get()
  async get(@UserId() userId: string) {
    return this.service.getConfig(userId);
  }

  @Put()
  async save(@UserId() userId: string, @Body() body: unknown) {
    const input = parseOrThrow(aiConfigInputSchema, body);
    return this.service.saveConfig(userId, input);
  }

  @Delete()
  @HttpCode(204)
  async remove(@UserId() userId: string) {
    await this.service.deleteConfig(userId);
  }
}
