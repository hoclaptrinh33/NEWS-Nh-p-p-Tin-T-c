import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AiPipelineService } from '../../ai-pipeline/ai-pipeline.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { ApproveArticleDto } from './dto/approve-article.dto';
import { CreateArticleDto } from './dto/create-article.dto';
import { ListArticlesDto } from './dto/list-articles.dto';
import { PublishArticleDto } from './dto/publish-article.dto';
import { RejectArticleDto } from './dto/reject-article.dto';
import { SubmitArticleDto } from './dto/submit-article.dto';
import { UnpublishArticleDto } from './dto/unpublish-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

type WorkflowStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';

@Injectable()
export class ArticlesService {
  private readonly logger = new Logger(ArticlesService.name);

  constructor(
    private readonly prismaService: PrismaService,
    private readonly aiPipelineService: AiPipelineService,
  ) { }

  async listArticles(listArticlesDto: ListArticlesDto, user: AuthenticatedUser) {
    const page = listArticlesDto.page ?? 1;
    const pageSize = listArticlesDto.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const where = this.buildListWhereClause(listArticlesDto, user);

    const [totalItems, articles] = await this.prismaService.$transaction([
      this.prismaService.article.count({ where }),
      this.prismaService.article.findMany({
        where,
        orderBy: {
          updatedAt: 'desc',
        },
        skip,
        take: pageSize,
        include: {
          author: {
            select: {
              id: true,
              email: true,
              fullName: true,
            },
          },
          highlightScores: {
            orderBy: {
              scoredAt: 'desc',
            },
            take: 1,
            select: {
              id: true,
              finalScore: true,
              passedThreshold: true,
              isManualOverride: true,
              scoredAt: true,
              summaries: {
                orderBy: {
                  versionNo: 'desc',
                },
                take: 1,
                select: {
                  summaryText: true,
                },
              },
            },
          },
          articleCategories: {
            select: {
              categoryId: true,
            },
          },
          articleTags: {
            select: {
              tagId: true,
            },
          },
          articleMedia: {
            select: {
              mediaAssetId: true,
            },
          },
        },
      }),
    ]);

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);

    return {
      items: articles.map((article: {
        id: bigint;
        slug: string;
        title: string;
        excerpt: string | null;
        workflowStatus: WorkflowStatus;
        publishedAt: Date | null;
        updatedAt: Date;
        author: {
          id: bigint;
          email: string;
          fullName: string;
        };
        highlightScores: Array<{
          id: bigint;
          finalScore: unknown;
          passedThreshold: boolean;
          isManualOverride: boolean;
          scoredAt: Date;
          summaries: Array<{
            summaryText: string;
          }>;
        }>;
        articleCategories: Array<{ categoryId: bigint }>;
        articleTags: Array<{ tagId: bigint }>;
        articleMedia: Array<{ mediaAssetId: bigint }>;
      }) => {
        const latestHighlight = article.highlightScores[0];

        return {
          id: article.id.toString(),
          slug: article.slug,
          title: article.title,
          excerpt: article.excerpt,
          workflowStatus: article.workflowStatus,
          publishedAt: article.publishedAt?.toISOString() ?? null,
          isHighlighted: latestHighlight?.passedThreshold ?? false,
          highlightScore: latestHighlight
            ? {
              id: latestHighlight.id.toString(),
              finalScore: Number(latestHighlight.finalScore),
              passedThreshold: latestHighlight.passedThreshold,
              isManualOverride: latestHighlight.isManualOverride,
              summary: latestHighlight.summaries[0]?.summaryText ?? null,
              scoredAt: latestHighlight.scoredAt.toISOString(),
            }
            : null,
          author: {
            id: article.author.id.toString(),
            email: article.author.email,
            fullName: article.author.fullName,
          },
          categoryIds: article.articleCategories.map((item: { categoryId: bigint }) => Number(item.categoryId)),
          tagIds: article.articleTags.map((item: { tagId: bigint }) => Number(item.tagId)),
          mediaIds: article.articleMedia.map((item: { mediaAssetId: bigint }) => Number(item.mediaAssetId)),
          updatedAt: article.updatedAt.toISOString(),
        };
      }),
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async getArticleDetail(articleId: string, user: AuthenticatedUser) {
    const id = this.parseBigInt(articleId, 'ID bài viết không hợp lệ');

    const article = await this.prismaService.article.findUnique({
      where: {
        id,
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            fullName: true,
          },
        },
        articleCategories: {
          select: {
            categoryId: true,
          },
        },
        articleTags: {
          select: {
            tagId: true,
          },
        },
        articleMedia: {
          select: {
            mediaAssetId: true,
          },
        },
      },
    });

    if (!article) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    if (!this.canManageAnyArticles(user) && article.authorId.toString() !== user.id) {
      throw new ForbiddenException('Bạn chỉ có thể xem bài viết của mình');
    }

    return {
      id: article.id.toString(),
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt,
      body: article.body,
      workflowStatus: article.workflowStatus,
      publishedAt: article.publishedAt?.toISOString() ?? null,
      author: {
        id: article.author.id.toString(),
        email: article.author.email,
        fullName: article.author.fullName,
      },
      categoryIds: article.articleCategories.map((item: { categoryId: bigint }) => Number(item.categoryId)),
      tagIds: article.articleTags.map((item: { tagId: bigint }) => Number(item.tagId)),
      mediaIds: article.articleMedia.map((item: { mediaAssetId: bigint }) => Number(item.mediaAssetId)),
      createdAt: article.createdAt.toISOString(),
      updatedAt: article.updatedAt.toISOString(),
    };
  }

  async createArticle(createArticleDto: CreateArticleDto, user: AuthenticatedUser) {
    const authorId = this.parseBigInt(user.id, 'ID người dùng không hợp lệ');
    const slug = await this.ensureUniqueSlug(this.slugify(createArticleDto.title));
    const categoryIds = await this.resolveExistingCategoryIds(createArticleDto.categoryIds);
    const tagIds = await this.resolveExistingTagIds(createArticleDto.tagIds ?? []);
    const mediaIds = await this.resolveExistingMediaIds(createArticleDto.mediaIds ?? []);

    const article = await this.prismaService.article.create({
      data: {
        authorId,
        slug,
        title: createArticleDto.title,
        excerpt: createArticleDto.excerpt,
        body: createArticleDto.body,
        articleCategories: {
          create: categoryIds.map((categoryId) => ({
            categoryId,
          })),
        },
        articleTags: {
          create: tagIds.map((tagId) => ({
            tagId,
          })),
        },
        articleMedia: {
          create: mediaIds.map((mediaAssetId) => ({
            mediaAssetId,
          })),
        },
      },
      include: {
        articleCategories: {
          select: {
            categoryId: true,
          },
        },
        articleTags: {
          select: {
            tagId: true,
          },
        },
        articleMedia: {
          select: {
            mediaAssetId: true,
          },
        },
      },
    });

    return {
      id: article.id.toString(),
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt,
      categoryIds: article.articleCategories.map((item: { categoryId: bigint }) =>
        Number(item.categoryId),
      ),
      tagIds: article.articleTags.map((item: { tagId: bigint }) => Number(item.tagId)),
      mediaIds: article.articleMedia.map((item: { mediaAssetId: bigint }) => Number(item.mediaAssetId)),
      workflowStatus: article.workflowStatus,
      createdAt: article.createdAt.toISOString(),
    };
  }

  async updateArticle(articleId: string, updateArticleDto: UpdateArticleDto, user: AuthenticatedUser) {
    const article = await this.findArticleById(articleId);

    this.assertCanManageArticle(article.authorId, user, 'Bạn chỉ có thể chỉnh sửa bài viết của mình');

    const hasTaxonomyChanges =
      updateArticleDto.categoryIds !== undefined ||
      updateArticleDto.tagIds !== undefined ||
      updateArticleDto.mediaIds !== undefined;

    if (!updateArticleDto.title && !updateArticleDto.excerpt && !updateArticleDto.body && !hasTaxonomyChanges) {
      throw new BadRequestException('Yêu cầu ít nhất một trường cần cập nhật');
    }

    const categoryIds =
      updateArticleDto.categoryIds !== undefined
        ? await this.resolveExistingCategoryIds(updateArticleDto.categoryIds)
        : undefined;
    const tagIds =
      updateArticleDto.tagIds !== undefined
        ? await this.resolveExistingTagIds(updateArticleDto.tagIds)
        : undefined;
    const mediaIds =
      updateArticleDto.mediaIds !== undefined
        ? await this.resolveExistingMediaIds(updateArticleDto.mediaIds)
        : undefined;

    const updatedArticle = await this.prismaService.article.update({
      where: {
        id: article.id,
      },
      data: {
        title: updateArticleDto.title,
        excerpt: updateArticleDto.excerpt,
        body: updateArticleDto.body,
        articleCategories:
          categoryIds === undefined
            ? undefined
            : {
              deleteMany: {},
              create: categoryIds.map((categoryId) => ({
                categoryId,
              })),
            },
        articleTags:
          tagIds === undefined
            ? undefined
            : {
              deleteMany: {},
              create: tagIds.map((tagId) => ({
                tagId,
              })),
            },
        articleMedia:
          mediaIds === undefined
            ? undefined
            : {
              deleteMany: {},
              create: mediaIds.map((mediaAssetId) => ({
                mediaAssetId,
              })),
            },
      },
      include: {
        articleCategories: {
          select: {
            categoryId: true,
          },
        },
        articleTags: {
          select: {
            tagId: true,
          },
        },
        articleMedia: {
          select: {
            mediaAssetId: true,
          },
        },
      },
    });

    return {
      id: updatedArticle.id.toString(),
      slug: updatedArticle.slug,
      title: updatedArticle.title,
      excerpt: updatedArticle.excerpt,
      categoryIds: updatedArticle.articleCategories.map((item: { categoryId: bigint }) =>
        Number(item.categoryId),
      ),
      tagIds: updatedArticle.articleTags.map((item: { tagId: bigint }) => Number(item.tagId)),
      mediaIds: updatedArticle.articleMedia.map((item: { mediaAssetId: bigint }) =>
        Number(item.mediaAssetId),
      ),
      workflowStatus: updatedArticle.workflowStatus,
      updatedAt: updatedArticle.updatedAt.toISOString(),
    };
  }

  async submitArticle(articleId: string, submitArticleDto: SubmitArticleDto, user: AuthenticatedUser) {
    const article = await this.findArticleById(articleId);
    const actorUserId = this.parseBigInt(user.id, 'ID người dùng không hợp lệ');

    this.assertCanManageArticle(article.authorId, user, 'Bạn chỉ có thể gửi duyệt bài viết của mình');
    this.assertWorkflowTransition(article.workflowStatus as WorkflowStatus, 'submit');

    const [updatedArticle] = await this.prismaService.$transaction([
      this.prismaService.article.update({
        where: {
          id: article.id,
        },
        data: {
          workflowStatus: 'PENDING_REVIEW',
        },
      }),
      this.prismaService.auditLog.create({
        data: {
          actorUserId,
          resource: 'articles',
          action: 'articles.submit_review',
          resourceId: article.id.toString(),
          metadata: this.buildAuditMetadata({
            fromStatus: article.workflowStatus,
            toStatus: 'PENDING_REVIEW',
            note: submitArticleDto.note,
          }),
        },
      }),
    ]);

    return this.buildWorkflowResponse(updatedArticle);
  }

  async approveArticle(articleId: string, approveArticleDto: ApproveArticleDto, user: AuthenticatedUser) {
    const article = await this.findArticleById(articleId);
    const actorUserId = this.parseBigInt(user.id, 'ID người dùng không hợp lệ');

    this.assertWorkflowTransition(article.workflowStatus as WorkflowStatus, 'approve');

    const [updatedArticle] = await this.prismaService.$transaction([
      this.prismaService.article.update({
        where: {
          id: article.id,
        },
        data: {
          workflowStatus: 'APPROVED',
        },
      }),
      this.prismaService.auditLog.create({
        data: {
          actorUserId,
          resource: 'articles',
          action: 'articles.approve',
          resourceId: article.id.toString(),
          metadata: this.buildAuditMetadata({
            fromStatus: article.workflowStatus,
            toStatus: 'APPROVED',
            note: approveArticleDto.note,
          }),
        },
      }),
    ]);

    return this.buildWorkflowResponse(updatedArticle);
  }

  async rejectArticle(articleId: string, rejectArticleDto: RejectArticleDto, user: AuthenticatedUser) {
    const article = await this.findArticleById(articleId);
    const actorUserId = this.parseBigInt(user.id, 'ID người dùng không hợp lệ');

    this.assertWorkflowTransition(article.workflowStatus as WorkflowStatus, 'reject');

    const [updatedArticle] = await this.prismaService.$transaction([
      this.prismaService.article.update({
        where: {
          id: article.id,
        },
        data: {
          workflowStatus: 'DRAFT',
          publishedAt: null,
        },
      }),
      this.prismaService.auditLog.create({
        data: {
          actorUserId,
          resource: 'articles',
          action: 'articles.reject',
          resourceId: article.id.toString(),
          metadata: this.buildAuditMetadata({
            fromStatus: article.workflowStatus,
            toStatus: 'DRAFT',
            note: rejectArticleDto.note,
          }),
        },
      }),
    ]);

    return this.buildWorkflowResponse(updatedArticle);
  }

  async publishArticle(articleId: string, publishArticleDto: PublishArticleDto, user: AuthenticatedUser) {
    const article = await this.findArticleById(articleId);
    const actorUserId = this.parseBigInt(user.id, 'ID người dùng không hợp lệ');

    this.assertWorkflowTransition(article.workflowStatus as WorkflowStatus, 'publish');
    const publishAt = this.resolvePublishAt(publishArticleDto.publishAt);

    const [updatedArticle] = await this.prismaService.$transaction([
      this.prismaService.article.update({
        where: {
          id: article.id,
        },
        data: {
          workflowStatus: 'PUBLISHED',
          publishedAt: publishAt,
        },
      }),
      this.prismaService.auditLog.create({
        data: {
          actorUserId,
          resource: 'articles',
          action: 'articles.publish',
          resourceId: article.id.toString(),
          metadata: this.buildAuditMetadata({
            fromStatus: article.workflowStatus,
            toStatus: 'PUBLISHED',
            note: publishArticleDto.note,
            publishAt: publishAt.toISOString(),
          }),
        },
      }),
    ]);

    try {
      await this.aiPipelineService.enqueueScoreArticleJob({
        articleId: updatedArticle.id.toString(),
        publishedAt: (updatedArticle.publishedAt ?? publishAt).toISOString(),
        triggerUserId: actorUserId.toString(),
      });
    } catch (error) {
      this.logger.error(
        `Khong the enqueue job cham diem AI cho bai viet ${updatedArticle.id.toString()}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return this.buildWorkflowResponse(updatedArticle);
  }

  async unpublishArticle(articleId: string, unpublishArticleDto: UnpublishArticleDto, user: AuthenticatedUser) {
    const article = await this.findArticleById(articleId);
    const actorUserId = this.parseBigInt(user.id, 'ID người dùng không hợp lệ');

    this.assertWorkflowTransition(article.workflowStatus as WorkflowStatus, 'unpublish');

    const [updatedArticle] = await this.prismaService.$transaction([
      this.prismaService.article.update({
        where: {
          id: article.id,
        },
        data: {
          workflowStatus: 'APPROVED',
          publishedAt: null,
        },
      }),
      this.prismaService.auditLog.create({
        data: {
          actorUserId,
          resource: 'articles',
          action: 'articles.unpublish',
          resourceId: article.id.toString(),
          metadata: this.buildAuditMetadata({
            fromStatus: article.workflowStatus,
            toStatus: 'APPROVED',
            note: unpublishArticleDto.note,
          }),
        },
      }),
    ]);

    return this.buildWorkflowResponse(updatedArticle);
  }

  async deleteArticle(articleId: string, user: AuthenticatedUser) {
    const id = this.parseBigInt(articleId, 'ID bài viết không hợp lệ');
    const actorUserId = this.parseBigInt(user.id, 'ID người dùng không hợp lệ');

    const article = await this.prismaService.article.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        slug: true,
        title: true,
        workflowStatus: true,
      },
    });

    if (!article) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    await this.prismaService.$transaction([
      this.prismaService.article.delete({
        where: {
          id: article.id,
        },
      }),
      this.prismaService.auditLog.create({
        data: {
          actorUserId,
          resource: 'articles',
          action: 'articles.delete',
          resourceId: article.id.toString(),
          metadata: this.buildAuditMetadata({
            slug: article.slug,
            title: article.title,
            fromStatus: article.workflowStatus,
          }),
        },
      }),
    ]);

    return {
      id: article.id.toString(),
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

  private async ensureUniqueSlug(baseSlug: string): Promise<string> {
    const sanitizedBaseSlug = baseSlug || `bai-viet-${Date.now()}`;
    let candidate = sanitizedBaseSlug;
    let counter = 1;

    while (true) {
      const existingArticle = await this.prismaService.article.findUnique({
        where: {
          slug: candidate,
        },
      });

      if (!existingArticle) {
        return candidate;
      }

      counter += 1;
      candidate = `${sanitizedBaseSlug}-${counter}`;
    }
  }

  private async resolveExistingCategoryIds(categoryIds: number[]): Promise<bigint[]> {
    const normalizedIds = this.normalizeNumericIds(categoryIds, 'Danh mục');

    const categories = await this.prismaService.category.findMany({
      where: {
        id: {
          in: normalizedIds,
        },
      },
      select: {
        id: true,
      },
    });

    const foundIds = new Set(
      categories.map((category: { id: bigint }) => category.id.toString()),
    );
    const missingIds = normalizedIds
      .filter((categoryId) => !foundIds.has(categoryId.toString()))
      .map((categoryId) => categoryId.toString());

    if (missingIds.length > 0) {
      throw new BadRequestException(`Danh mục không tồn tại: ${missingIds.join(', ')}`);
    }

    return normalizedIds;
  }

  private async resolveExistingTagIds(tagIds: number[]): Promise<bigint[]> {
    const normalizedIds = this.normalizeNumericIds(tagIds, 'Thẻ');

    if (normalizedIds.length === 0) {
      return [];
    }

    const tags = await this.prismaService.tag.findMany({
      where: {
        id: {
          in: normalizedIds,
        },
      },
      select: {
        id: true,
      },
    });

    const foundIds = new Set(tags.map((tag: { id: bigint }) => tag.id.toString()));
    const missingIds = normalizedIds
      .filter((tagId) => !foundIds.has(tagId.toString()))
      .map((tagId) => tagId.toString());

    if (missingIds.length > 0) {
      throw new BadRequestException(`Thẻ không tồn tại: ${missingIds.join(', ')}`);
    }

    return normalizedIds;
  }

  private async resolveExistingMediaIds(mediaIds: number[]): Promise<bigint[]> {
    const normalizedIds = this.normalizeNumericIds(mediaIds, 'Media');

    if (normalizedIds.length === 0) {
      return [];
    }

    const mediaAssets = await this.prismaService.mediaAsset.findMany({
      where: {
        id: {
          in: normalizedIds,
        },
      },
      select: {
        id: true,
      },
    });

    const foundIds = new Set(mediaAssets.map((mediaAsset: { id: bigint }) => mediaAsset.id.toString()));
    const missingIds = normalizedIds
      .filter((mediaId) => !foundIds.has(mediaId.toString()))
      .map((mediaId) => mediaId.toString());

    if (missingIds.length > 0) {
      throw new BadRequestException(`Media không tồn tại: ${missingIds.join(', ')}`);
    }

    return normalizedIds;
  }

  private normalizeNumericIds(values: number[], label: string): bigint[] {
    const normalizedValues = Array.from(new Set(values));

    for (const value of normalizedValues) {
      if (!Number.isInteger(value) || value <= 0) {
        throw new BadRequestException(`${label} có ID không hợp lệ`);
      }
    }

    return normalizedValues.map((value) => BigInt(value));
  }

  private async findArticleById(articleId: string) {
    const id = this.parseBigInt(articleId, 'ID bài viết không hợp lệ');

    const article = await this.prismaService.article.findUnique({
      where: {
        id,
      },
    });

    if (!article) {
      throw new NotFoundException('Không tìm thấy bài viết');
    }

    return article;
  }

  private buildListWhereClause(listArticlesDto: ListArticlesDto, user: AuthenticatedUser) {
    const where: {
      authorId?: bigint;
      workflowStatus?: WorkflowStatus;
      OR?: Array<
        | {
          title: {
            contains: string;
            mode: 'insensitive';
          };
        }
        | {
          slug: {
            contains: string;
            mode: 'insensitive';
          };
        }
      >;
    } = {};

    if (listArticlesDto.workflowStatus) {
      where.workflowStatus = listArticlesDto.workflowStatus;
    }

    const search = this.normalizeNullableText(listArticlesDto.search);
    if (search) {
      const normalizedSlugSearch = this.slugify(search);

      where.OR = [
        {
          title: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];

      if (normalizedSlugSearch) {
        where.OR.push({
          slug: {
            contains: normalizedSlugSearch,
            mode: 'insensitive',
          },
        });
      }
    }

    const canManageAny = this.canManageAnyArticles(user);
    const requestedAuthorId =
      listArticlesDto.authorId !== undefined
        ? BigInt(listArticlesDto.authorId)
        : undefined;

    if (!canManageAny) {
      const currentUserId = this.parseBigInt(user.id, 'ID người dùng không hợp lệ');

      if (requestedAuthorId !== undefined && requestedAuthorId !== currentUserId) {
        throw new ForbiddenException('Bạn chỉ có thể xem danh sách bài viết của mình');
      }

      where.authorId = currentUserId;
      return where;
    }

    if (requestedAuthorId !== undefined) {
      where.authorId = requestedAuthorId;
    }

    return where;
  }

  private assertCanManageArticle(articleAuthorId: bigint, user: AuthenticatedUser, errorMessage: string): void {
    const canManageAny = this.canManageAnyArticles(user);

    if (!canManageAny && articleAuthorId.toString() !== user.id) {
      throw new ForbiddenException(errorMessage);
    }
  }

  private canManageAnyArticles(user: AuthenticatedUser): boolean {
    return user.roleCodes.includes('admin') || user.permissions.includes('articles.update_any');
  }

  private normalizeNullableText(valueRaw?: string): string | null {
    if (!valueRaw) {
      return null;
    }

    const normalized = valueRaw.trim();
    if (!normalized) {
      return null;
    }

    return normalized;
  }

  private assertWorkflowTransition(
    currentStatus: WorkflowStatus,
    action: 'submit' | 'approve' | 'reject' | 'publish' | 'unpublish',
  ): void {
    const transitions: Record<'submit' | 'approve' | 'reject' | 'publish' | 'unpublish', WorkflowStatus[]> = {
      submit: ['DRAFT'],
      approve: ['PENDING_REVIEW'],
      reject: ['PENDING_REVIEW'],
      publish: ['APPROVED'],
      unpublish: ['PUBLISHED'],
    };

    const allowedStatuses = transitions[action];
    if (!allowedStatuses.includes(currentStatus)) {
      throw new ConflictException(
        `Không thể thực hiện thao tác ${action} khi bài viết đang ở trạng thái ${currentStatus}`,
      );
    }
  }

  private resolvePublishAt(publishAtRaw?: string): Date {
    if (!publishAtRaw) {
      return new Date();
    }

    const publishAt = new Date(publishAtRaw);
    if (Number.isNaN(publishAt.getTime())) {
      throw new BadRequestException('Thời điểm xuất bản không hợp lệ');
    }

    if (publishAt.getTime() < Date.now()) {
      throw new BadRequestException('Thời điểm xuất bản không được nhỏ hơn hiện tại');
    }

    return publishAt;
  }

  private buildWorkflowResponse(article: {
    id: bigint;
    slug: string;
    title: string;
    workflowStatus: WorkflowStatus;
    publishedAt: Date | null;
    updatedAt: Date;
  }) {
    return {
      id: article.id.toString(),
      slug: article.slug,
      title: article.title,
      workflowStatus: article.workflowStatus,
      publishedAt: article.publishedAt?.toISOString() ?? null,
      updatedAt: article.updatedAt.toISOString(),
    };
  }

  private buildAuditMetadata(values: Record<string, unknown>): any {
    const normalized = Object.entries(values).filter(([, value]) => value !== undefined && value !== null);

    if (normalized.length === 0) {
      return undefined;
    }

    return Object.fromEntries(normalized);
  }
}
