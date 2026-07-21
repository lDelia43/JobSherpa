import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { analyticsEventSchema } from '@jobsherpa/shared';
import { parseOrThrow } from '../../common/validation';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly service: AnalyticsService) {}

  @Post('event')
  @HttpCode(204)
  async record(@Body() body: unknown) {
    const input = parseOrThrow(analyticsEventSchema, body);
    await this.service.record(input);
  }

  /** Reporte interno agregado — sin PII (criterio de aceptación 7). */
  @Get('report')
  async report() {
    return this.service.report();
  }
}
