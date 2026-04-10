import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { RequirePermission } from '../../auth/decorators/require-permission.decorator';
import { CsrfGuard } from '../../auth/guards/csrf.guard';
import { JwtCookieAuthGuard } from '../../auth/guards/jwt-cookie-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { buildSuccessResponse, resolveRequestId } from '../../common/utils/request-meta.util';
import { ListHighlightsDto } from './dto/list-highlights.dto';
import { UpdateHighlightOverrideDto } from './dto/update-highlight-override.dto';
import { HighlightsService } from './highlights.service';

@Controller('cms/highlights')
@UseGuards(JwtCookieAuthGuard, CsrfGuard, PermissionsGuard)
export class HighlightsController {
  constructor(private readonly highlightsService: HighlightsService) { }

  @Post('articles/:articleId/toggle')
  @RequirePermission('highlights.manual_override')
  async toggleManualHighlight(
    @Param('articleId') articleId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const result = await this.highlightsService.toggleManualHighlight(articleId, actor);
    return buildSuccessResponse(result, resolveRequestId(request));
  }

  @Get()
  @RequirePermission('highlights.manual_override')
  async listHighlights(@Query() listHighlightsDto: ListHighlightsDto, @Req() request: Request) {
    const highlights = await this.highlightsService.listHighlights(listHighlightsDto);
    return buildSuccessResponse(highlights, resolveRequestId(request));
  }

  @Patch(':id/override')
  @RequirePermission('highlights.manual_override')
  async overrideHighlight(
    @Param('id') highlightId: string,
    @Body() updateHighlightOverrideDto: UpdateHighlightOverrideDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    const highlight = await this.highlightsService.overrideHighlight(
      highlightId,
      updateHighlightOverrideDto,
      actor,
    );
    return buildSuccessResponse(highlight, resolveRequestId(request));
  }
}