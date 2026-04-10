import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';

@Injectable()
export class TagsService {
  constructor(private readonly prismaService: PrismaService) {}

  async listTags() {
    const tags = await this.prismaService.tag.findMany({
      orderBy: {
        name: 'asc',
      },
    });

    return tags.map((tag: { id: bigint; name: string; slug: string; createdAt: Date; updatedAt: Date }) =>
      this.buildTagResponse(tag),
    );
  }

  async createTag(createTagDto: CreateTagDto) {
    const normalizedName = createTagDto.name.trim();
    if (!normalizedName) {
      throw new BadRequestException('Tên thẻ không được để trống');
    }

    const slug = await this.ensureUniqueSlug(this.slugify(normalizedName));

    const tag = await this.prismaService.tag.create({
      data: {
        name: normalizedName,
        slug,
      },
    });

    return this.buildTagResponse(tag);
  }

  async updateTag(tagIdRaw: string, updateTagDto: UpdateTagDto) {
    if (!updateTagDto.name) {
      throw new BadRequestException('Yêu cầu ít nhất một trường cần cập nhật');
    }

    const tagId = this.parseBigInt(tagIdRaw, 'ID thẻ không hợp lệ');
    const existingTag = await this.prismaService.tag.findUnique({
      where: {
        id: tagId,
      },
    });

    if (!existingTag) {
      throw new NotFoundException('Không tìm thấy thẻ');
    }

    const normalizedName = updateTagDto.name.trim();
    if (!normalizedName) {
      throw new BadRequestException('Tên thẻ không được để trống');
    }

    const slug = await this.ensureUniqueSlug(this.slugify(normalizedName), existingTag.id);

    const tag = await this.prismaService.tag.update({
      where: {
        id: existingTag.id,
      },
      data: {
        name: normalizedName,
        slug,
      },
    });

    return this.buildTagResponse(tag);
  }

  async deleteTag(tagIdRaw: string) {
    const tagId = this.parseBigInt(tagIdRaw, 'ID thẻ không hợp lệ');

    const existingTag = await this.prismaService.tag.findUnique({
      where: {
        id: tagId,
      },
    });

    if (!existingTag) {
      throw new NotFoundException('Không tìm thấy thẻ');
    }

    const attachedArticleCount = await this.prismaService.articleTag.count({
      where: {
        tagId: existingTag.id,
      },
    });

    if (attachedArticleCount > 0) {
      throw new ConflictException('Không thể xóa thẻ đang được gắn với bài viết');
    }

    await this.prismaService.tag.delete({
      where: {
        id: existingTag.id,
      },
    });

    return {
      id: existingTag.id.toString(),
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
      .slice(0, 130);
  }

  private async ensureUniqueSlug(baseSlug: string, ignoredTagId?: bigint): Promise<string> {
    const sanitizedBaseSlug = baseSlug || `the-${Date.now()}`;
    let candidate = sanitizedBaseSlug;
    let counter = 1;

    while (true) {
      const existingTag = await this.prismaService.tag.findUnique({
        where: {
          slug: candidate,
        },
      });

      if (!existingTag || existingTag.id === ignoredTagId) {
        return candidate;
      }

      counter += 1;
      candidate = `${sanitizedBaseSlug}-${counter}`;
    }
  }

  private buildTagResponse(tag: {
    id: bigint;
    name: string;
    slug: string;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: tag.id.toString(),
      name: tag.name,
      slug: tag.slug,
      createdAt: tag.createdAt.toISOString(),
      updatedAt: tag.updatedAt.toISOString(),
    };
  }
}
