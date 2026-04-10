import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { PublicApiService } from './public-api.service';
import { buildSuccessResponse, resolveRequestId } from '../common/utils/request-meta.util';
import { ListPublicArticlesDto } from './dto/list-public-articles.dto';

@Controller('public/articles')
export class PublicArticlesController {
  constructor(private readonly publicApiService: PublicApiService) {}

  @Get()
  async listArticles(
    @Query() listPublicArticlesDto: ListPublicArticlesDto,
    @Req() request: Request,
  ) {
    const data = await this.publicApiService.listArticles(listPublicArticlesDto);
    return buildSuccessResponse(data, resolveRequestId(request));
  }

  @Get(':slug')
  async getArticleBySlug(
    @Param('slug') slug: string,
    @Req() request: Request,
  ) {
    const data = await this.publicApiService.getArticleBySlug(slug);
    return buildSuccessResponse(data, resolveRequestId(request));
  }
}
