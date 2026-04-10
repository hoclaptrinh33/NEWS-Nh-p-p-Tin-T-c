import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { RequirePermission } from '../../auth/decorators/require-permission.decorator';
import { CsrfGuard } from '../../auth/guards/csrf.guard';
import { JwtCookieAuthGuard } from '../../auth/guards/jwt-cookie-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { buildSuccessResponse, resolveRequestId } from '../../common/utils/request-meta.util';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Controller('cms/categories')
@UseGuards(JwtCookieAuthGuard, CsrfGuard, PermissionsGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @RequirePermission('categories.read')
  async listCategories(@Req() request: Request) {
    const categories = await this.categoriesService.listCategories();
    return buildSuccessResponse(categories, resolveRequestId(request));
  }

  @Post()
  @RequirePermission('categories.manage')
  async createCategory(
    @Body() createCategoryDto: CreateCategoryDto,
    @Req() request: Request,
  ) {
    const category = await this.categoriesService.createCategory(createCategoryDto);
    return buildSuccessResponse(category, resolveRequestId(request));
  }

  @Patch(':id')
  @RequirePermission('categories.manage')
  async updateCategory(
    @Param('id') categoryId: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
    @Req() request: Request,
  ) {
    const category = await this.categoriesService.updateCategory(categoryId, updateCategoryDto);
    return buildSuccessResponse(category, resolveRequestId(request));
  }

  @Delete(':id')
  @RequirePermission('categories.manage')
  async deleteCategory(@Param('id') categoryId: string, @Req() request: Request) {
    const result = await this.categoriesService.deleteCategory(categoryId);
    return buildSuccessResponse(result, resolveRequestId(request));
  }
}
