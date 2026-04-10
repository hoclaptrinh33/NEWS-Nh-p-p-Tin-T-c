import { Module } from '@nestjs/common';
import { PublicApiService } from './public-api.service';
import { PublicHomeController } from './public-home.controller';
import { PublicArticlesController } from './public-articles.controller';
import { PublicHighlightsController } from './public-highlights.controller';
import { PublicWidgetsController } from './public-widgets.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [
    PublicHomeController,
    PublicArticlesController,
    PublicHighlightsController,
    PublicWidgetsController,
  ],
  providers: [PublicApiService],
  exports: [PublicApiService],
})
export class PublicApiModule {}
