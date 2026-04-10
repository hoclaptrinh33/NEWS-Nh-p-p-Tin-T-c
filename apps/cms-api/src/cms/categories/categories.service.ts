import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prismaService: PrismaService) {}

  async listCategories() {
    const categories = await this.prismaService.category.findMany({
      orderBy: {
        name: 'asc',
      },
    });

    return categories.map((category: { id: bigint; name: string; slug: string; createdAt: Date; updatedAt: Date }) =>
      this.buildCategoryResponse(category),
    );
  }

  async createCategory(createCategoryDto: CreateCategoryDto) {
    const normalizedName = createCategoryDto.name.trim();
    if (!normalizedName) {
      throw new BadRequestException('Tên danh mục không được để trống');
    }

    const slug = await this.ensureUniqueSlug(this.slugify(normalizedName));

    const category = await this.prismaService.category.create({
      data: {
        name: normalizedName,
        slug,
      },
    });

    return this.buildCategoryResponse(category);
  }

  async updateCategory(categoryIdRaw: string, updateCategoryDto: UpdateCategoryDto) {
    if (!updateCategoryDto.name) {
      throw new BadRequestException('Yêu cầu ít nhất một trường cần cập nhật');
    }

    const categoryId = this.parseBigInt(categoryIdRaw, 'ID danh mục không hợp lệ');
    const existingCategory = await this.prismaService.category.findUnique({
      where: {
        id: categoryId,
      },
    });

    if (!existingCategory) {
      throw new NotFoundException('Không tìm thấy danh mục');
    }

    const normalizedName = updateCategoryDto.name.trim();
    if (!normalizedName) {
      throw new BadRequestException('Tên danh mục không được để trống');
    }

    const slug = await this.ensureUniqueSlug(this.slugify(normalizedName), existingCategory.id);

    const category = await this.prismaService.category.update({
      where: {
        id: existingCategory.id,
      },
      data: {
        name: normalizedName,
        slug,
      },
    });

    return this.buildCategoryResponse(category);
  }

  async deleteCategory(categoryIdRaw: string) {
    const categoryId = this.parseBigInt(categoryIdRaw, 'ID danh mục không hợp lệ');

    const existingCategory = await this.prismaService.category.findUnique({
      where: {
        id: categoryId,
      },
    });

    if (!existingCategory) {
      throw new NotFoundException('Không tìm thấy danh mục');
    }

    const attachedArticleCount = await this.prismaService.articleCategory.count({
      where: {
        categoryId: existingCategory.id,
      },
    });

    if (attachedArticleCount > 0) {
      throw new ConflictException('Không thể xóa danh mục đang được gắn với bài viết');
    }

    await this.prismaService.category.delete({
      where: {
        id: existingCategory.id,
      },
    });

    return {
      id: existingCategory.id.toString(),
      deleted: true,
    };
  }

  private parseBigInt(value: string, errorMessage: string): bigint {
    try {
      return BigInt(value);
    } catch {
      throw new BadRequestException(errorMessage);
    }
  }

  private slugify(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 180);
  }

  private async ensureUniqueSlug(baseSlug: string, ignoredCategoryId?: bigint): Promise<string> {
    const sanitizedBaseSlug = baseSlug || `danh-muc-${Date.now()}`;
    let candidate = sanitizedBaseSlug;
    let counter = 1;

    while (true) {
      const existingCategory = await this.prismaService.category.findUnique({
        where: {
          slug: candidate,
        },
      });

      if (!existingCategory || existingCategory.id === ignoredCategoryId) {
        return candidate;
      }

      counter += 1;
      candidate = `${sanitizedBaseSlug}-${counter}`;
    }
  }

  private buildCategoryResponse(category: {
    id: bigint;
    name: string;
    slug: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: category.id.toString(),
      name: category.name,
      slug: category.slug,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    };
  }
}
