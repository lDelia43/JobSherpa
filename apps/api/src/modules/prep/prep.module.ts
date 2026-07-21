import { Module } from '@nestjs/common';
import { AiProviderModule } from '../ai-provider/ai-provider.module';
import { PrepController } from './prep.controller';
import { PrepService } from './prep.service';

@Module({
  imports: [AiProviderModule],
  controllers: [PrepController],
  providers: [PrepService],
})
export class PrepModule {}
