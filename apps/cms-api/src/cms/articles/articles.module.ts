import { Module } from '@nestjs/common';
import { AiPipelineModule } from '../../ai-pipeline/ai-pipeline.module';
import { AuthModule } from '../../auth/auth.module';
import { ArticlesController } from './articles.controller';
import { ArticlesService } from './articles.service';

@Module({
  imports: [AuthModule, AiPipelineModule],
  controllers: [ArticlesController],
  providers: [ArticlesService],
})
export class CmsArticlesModule {}
