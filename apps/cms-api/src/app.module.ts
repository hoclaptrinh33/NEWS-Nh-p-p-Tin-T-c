import { Module } from '@nestjs/common';
import { AiPipelineModule } from './ai-pipeline/ai-pipeline.module';
import { AuthModule } from './auth/auth.module';
import { CmsArticlesModule } from './cms/articles/articles.module';
import { CmsCategoriesModule } from './cms/categories/categories.module';
import { CmsHighlightsModule } from './cms/highlights/highlights.module';
import { CmsMediaModule } from './cms/media/media.module';
import { CmsSystemSettingsModule } from './cms/system-settings/system-settings.module';
import { CmsTagsModule } from './cms/tags/tags.module';
import { CmsUsersModule } from './cms/users/users.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { TelemetryModule } from './telemetry/telemetry.module';

import { PublicApiModule } from './public-api/public-api.module';
import { WidgetsModule } from './widgets/widgets.module';

@Module({
  imports: [
    PrismaModule,
    AiPipelineModule,
    HealthModule,
    AuthModule,
    CmsArticlesModule,
    CmsCategoriesModule,
    CmsHighlightsModule,
    CmsMediaModule,
    CmsSystemSettingsModule,
    CmsTagsModule,
    CmsUsersModule,
    TelemetryModule,
    PublicApiModule,
    WidgetsModule,
  ],
})
export class AppModule {}
