import { Module } from '@nestjs/common';
import { AiPipelineService } from './ai-pipeline.service';

@Module({
  providers: [AiPipelineService],
  exports: [AiPipelineService],
})
export class AiPipelineModule {}
