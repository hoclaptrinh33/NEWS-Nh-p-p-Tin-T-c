import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { RequirePermission } from '../../auth/decorators/require-permission.decorator';
import { CsrfGuard } from '../../auth/guards/csrf.guard';
import { JwtCookieAuthGuard } from '../../auth/guards/jwt-cookie-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { buildSuccessResponse, resolveRequestId } from '../../common/utils/request-meta.util';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { TagsService } from './tags.service';

@Controller('cms/tags')
@UseGuards(JwtCookieAuthGuard, CsrfGuard, PermissionsGuard)
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Get()
  @RequirePermission('tags.read')
  async listTags(@Req() request: Request) {
    const tags = await this.tagsService.listTags();
    return buildSuccessResponse(tags, resolveRequestId(request));
  }

  @Post()
  @RequirePermission('tags.manage')
  async createTag(@Body() createTagDto: CreateTagDto, @Req() request: Request) {
    const tag = await this.tagsService.createTag(createTagDto);
    return buildSuccessResponse(tag, resolveRequestId(request));
  }

  @Patch(':id')
  @RequirePermission('tags.manage')
  async updateTag(
    @Param('id') tagId: string,
    @Body() updateTagDto: UpdateTagDto,
    @Req() request: Request,
  ) {
    const tag = await this.tagsService.updateTag(tagId, updateTagDto);
    return buildSuccessResponse(tag, resolveRequestId(request));
  }

  @Delete(':id')
  @RequirePermission('tags.manage')
  async deleteTag(@Param('id') tagId: string, @Req() request: Request) {
    const result = await this.tagsService.deleteTag(tagId);
    return buildSuccessResponse(result, resolveRequestId(request));
  }
}
