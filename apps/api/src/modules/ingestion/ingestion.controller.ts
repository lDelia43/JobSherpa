import { Controller, Post } from '@nestjs/common';
import { IngestionService } from './ingestion.service';

@Controller('ingestion')
export class IngestionController {
  constructor(private readonly service: IngestionService) {}

  /** Disparo manual para desarrollo y verificación. El cron corre solo. */
  @Post('run')
  async run() {
    return this.service.run();
  }
}
