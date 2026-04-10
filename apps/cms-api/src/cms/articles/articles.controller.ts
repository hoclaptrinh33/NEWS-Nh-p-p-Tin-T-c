import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { RequirePermission } from '../../auth/decorators/require-permission.decorator';
import { CsrfGuard } from '../../auth/guards/csrf.guard';
import { JwtCookieAuthGuard } from '../../auth/guards/jwt-cookie-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { buildSuccessResponse, resolveRequestId } from '../../common/utils/request-meta.util';
import { ArticlesService } from './articles.service';
import { ApproveArticleDto } from './dto/approve-article.dto';
import { CreateArticleDto } from './dto/create-article.dto';
import { ListArticlesDto } from './dto/list-articles.dto';
import { PublishArticleDto } from './dto/publish-article.dto';
import { RejectArticleDto } from './dto/reject-article.dto';
import { SubmitArticleDto } from './dto/submit-article.dto';
import { UnpublishArticleDto } from './dto/unpublish-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

@Controller('cms/articles')
@UseGuards(JwtCookieAuthGuard, CsrfGuard, PermissionsGuard)
export class ArticlesController {
  constructor(private readonly articlesService: ArticlesService) {}

  @Get()
  @RequirePermission('articles.update_own')
  async listArticles(
    @Query() listArticlesDto: ListArticlesDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const articles = await this.articlesService.listArticles(listArticlesDto, user);
    return buildSuccessResponse(articles, resolveRequestId(request));
  }

  @Get(':id')
  @RequirePermission('articles.update_own')
  async getArticleDetail(
    @Param('id') articleId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const article = await this.articlesService.getArticleDetail(articleId, user);
    return buildSuccessResponse(article, resolveRequestId(request));
  }

  @Post()
  @RequirePermission('articles.create')
  async createArticle(
    @Body() createArticleDto: CreateArticleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const article = await this.articlesService.createArticle(createArticleDto, user);
    return buildSuccessResponse(article, resolveRequestId(request));
  }

  @Patch(':id')
  @RequirePermission('articles.update_own')
  async updateArticle(
    @Param('id') articleId: string,
    @Body() updateArticleDto: UpdateArticleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const article = await this.articlesService.updateArticle(articleId, updateArticleDto, user);
    return buildSuccessResponse(article, resolveRequestId(request));
  }

  @Post(':id/submit')
  @HttpCode(200)
  @RequirePermission('articles.submit_review')
  async submitArticle(
    @Param('id') articleId: string,
    @Body() submitArticleDto: SubmitArticleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const article = await this.articlesService.submitArticle(articleId, submitArticleDto, user);
    return buildSuccessResponse(article, resolveRequestId(request));
  }

  @Post(':id/approve')
  @HttpCode(200)
  @RequirePermission('articles.approve')
  async approveArticle(
    @Param('id') articleId: string,
    @Body() approveArticleDto: ApproveArticleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const article = await this.articlesService.approveArticle(articleId, approveArticleDto, user);
    return buildSuccessResponse(article, resolveRequestId(request));
  }

  @Post(':id/reject')
  @HttpCode(200)
  @RequirePermission('articles.approve')
  async rejectArticle(
    @Param('id') articleId: string,
    @Body() rejectArticleDto: RejectArticleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const article = await this.articlesService.rejectArticle(articleId, rejectArticleDto, user);
    return buildSuccessResponse(article, resolveRequestId(request));
  }

  @Post(':id/publish')
  @HttpCode(200)
  @RequirePermission('articles.publish')
  async publishArticle(
    @Param('id') articleId: string,
    @Body() publishArticleDto: PublishArticleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const article = await this.articlesService.publishArticle(articleId, publishArticleDto, user);
    return buildSuccessResponse(article, resolveRequestId(request));
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  @RequirePermission('articles.unpublish')
  async unpublishArticle(
    @Param('id') articleId: string,
    @Body() unpublishArticleDto: UnpublishArticleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const article = await this.articlesService.unpublishArticle(articleId, unpublishArticleDto, user);
    return buildSuccessResponse(article, resolveRequestId(request));
  }

  @Delete(':id')
  @RequirePermission('articles.delete')
  async deleteArticle(
    @Param('id') articleId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const result = await this.articlesService.deleteArticle(articleId, user);
    return buildSuccessResponse(result, resolveRequestId(request));
  }
}
