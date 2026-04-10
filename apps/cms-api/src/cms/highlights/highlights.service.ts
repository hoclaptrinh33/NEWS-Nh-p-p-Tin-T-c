import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { PrismaService } from '../../prisma/prisma.service';
import { ListHighlightsDto } from './dto/list-highlights.dto';
import { UpdateHighlightOverrideDto } from './dto/update-highlight-override.dto';

@Injectable()
export class HighlightsService {
  constructor(private readonly prismaService: PrismaService) { }

  async toggleManualHighlight(articleIdRaw: string, actor: AuthenticatedUser) {
    const articleId = this.parseBigInt(articleIdRaw, 'ID bài viết không hợp lệ');
    const actorUserId = this.parseBigInt(actor.id, 'ID người dùng không hợp lệ');

    const article = await this.prismaService.article.findUnique({
      where: {
        id: articleId,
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

    if (article.workflowStatus !== 'PUBLISHED') {
      throw new BadRequestException('Chỉ có thể ghim highlight cho bài đã xuất bản');
    }

    const result = await this.prismaService.$transaction(async (tx) => {
      const latestHighlightScore = await tx.highlightScore.findFirst({
        where: {
          articleId: article.id,
        },
        orderBy: [
          {
            scoredAt: 'desc',
          },
          {
            id: 'desc',
          },
        ],
      });

      const placeholderSummary = 'Đang chờ hệ thống AI xử lý nội dung...';

      if (!latestHighlightScore) {
        const createdHighlightScore = await tx.highlightScore.create({
          data: {
            articleId: article.id,
            ruleScore: 0,
            aiScore: 0,
            finalScore: 99.99,
            passedThreshold: true,
            isManualOverride: true,
          },
        });

        await tx.highlightSummary.create({
          data: {
            highlightScoreId: createdHighlightScore.id,
            summaryText: placeholderSummary,
            modelName: 'manual-override',
            versionNo: 1,
          },
        });

        await tx.auditLog.create({
          data: {
            actorUserId,
            resource: 'highlights',
            action: 'highlights.toggle',
            resourceId: createdHighlightScore.id.toString(),
            metadata: {
              articleId: article.id.toString(),
              articleSlug: article.slug,
              mode: 'create_and_pin',
              oldPassedThreshold: null,
              newPassedThreshold: true,
              isManualOverride: true,
            },
          },
        });

        return {
          highlightScoreId: createdHighlightScore.id.toString(),
          articleId: article.id.toString(),
          articleTitle: article.title,
          isHighlighted: true,
          passedThreshold: true,
          isManualOverride: true,
          finalScore: Number(createdHighlightScore.finalScore),
          latestSummary: placeholderSummary,
        };
      }

      const nextPassedThreshold = !latestHighlightScore.passedThreshold;
      const nextFinalScore = nextPassedThreshold ? 99.99 : Number(latestHighlightScore.finalScore);

      const updatedHighlightScore = await tx.highlightScore.update({
        where: {
          id: latestHighlightScore.id,
        },
        data: {
          passedThreshold: nextPassedThreshold,
          finalScore: nextFinalScore,
          isManualOverride: true,
          scoredAt: new Date(),
        },
      });

      let latestSummary = await tx.highlightSummary.findFirst({
        where: {
          highlightScoreId: updatedHighlightScore.id,
        },
        orderBy: {
          versionNo: 'desc',
        },
      });

      if (!latestSummary && nextPassedThreshold) {
        latestSummary = await tx.highlightSummary.create({
          data: {
            highlightScoreId: updatedHighlightScore.id,
            summaryText: placeholderSummary,
            modelName: 'manual-override',
            versionNo: 1,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorUserId,
          resource: 'highlights',
          action: 'highlights.toggle',
          resourceId: updatedHighlightScore.id.toString(),
          metadata: {
            articleId: article.id.toString(),
            articleSlug: article.slug,
            mode: 'toggle_existing',
            oldPassedThreshold: latestHighlightScore.passedThreshold,
            newPassedThreshold: nextPassedThreshold,
            isManualOverride: true,
          },
        },
      });

      return {
        highlightScoreId: updatedHighlightScore.id.toString(),
        articleId: article.id.toString(),
        articleTitle: article.title,
        isHighlighted: nextPassedThreshold,
        passedThreshold: nextPassedThreshold,
        isManualOverride: true,
        finalScore: Number(updatedHighlightScore.finalScore),
        latestSummary: latestSummary?.summaryText ?? null,
      };
    });

    return result;
  }

  async listHighlights(listHighlightsDto: ListHighlightsDto) {
    const page = listHighlightsDto.page ?? 1;
    const pageSize = listHighlightsDto.pageSize ?? 20;
    const skip = (page - 1) * pageSize;

    const where =
      listHighlightsDto.passedThreshold === undefined
        ? {}
        : {
          passedThreshold: listHighlightsDto.passedThreshold,
        };

    const [totalItems, highlightScores] = await this.prismaService.$transaction([
      this.prismaService.highlightScore.count({ where }),
      this.prismaService.highlightScore.findMany({
        where,
        orderBy: [
          {
            scoredAt: 'desc',
          },
          {
            finalScore: 'desc',
          },
        ],
        skip,
        take: pageSize,
        include: {
          article: {
            select: {
              id: true,
              slug: true,
              title: true,
              excerpt: true,
              workflowStatus: true,
              publishedAt: true,
              updatedAt: true,
            },
          },
          summaries: {
            orderBy: {
              versionNo: 'desc',
            },
            take: 1,
          },
        },
      }),
    ]);

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);

    return {
      items: highlightScores.map((highlightScore) => ({
        id: highlightScore.id.toString(),
        article: {
          id: highlightScore.article.id.toString(),
          slug: highlightScore.article.slug,
          title: highlightScore.article.title,
          excerpt: highlightScore.article.excerpt,
          workflowStatus: highlightScore.article.workflowStatus,
          publishedAt: highlightScore.article.publishedAt?.toISOString() ?? null,
          updatedAt: highlightScore.article.updatedAt.toISOString(),
        },
        ruleScore: Number(highlightScore.ruleScore),
        aiScore: Number(highlightScore.aiScore),
        finalScore: Number(highlightScore.finalScore),
        passedThreshold: highlightScore.passedThreshold,
        isManualOverride: highlightScore.isManualOverride,
        latestSummary: highlightScore.summaries[0]?.summaryText ?? null,
        scoredAt: highlightScore.scoredAt.toISOString(),
      })),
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

  async overrideHighlight(
    highlightIdRaw: string,
    updateHighlightOverrideDto: UpdateHighlightOverrideDto,
    actor: AuthenticatedUser,
  ) {
    const highlightId = this.parseBigInt(highlightIdRaw, 'ID highlight không hợp lệ');
    const actorUserId = this.parseBigInt(actor.id, 'ID người dùng không hợp lệ');

    if (
      updateHighlightOverrideDto.ruleScore === undefined &&
      updateHighlightOverrideDto.aiScore === undefined &&
      updateHighlightOverrideDto.finalScore === undefined &&
      updateHighlightOverrideDto.passedThreshold === undefined
    ) {
      throw new BadRequestException('Yêu cầu ít nhất một trường cần override');
    }

    const highlightScore = await this.prismaService.highlightScore.findUnique({
      where: {
        id: highlightId,
      },
      include: {
        article: {
          select: {
            id: true,
            slug: true,
            title: true,
          },
        },
      },
    });

    if (!highlightScore) {
      throw new NotFoundException('Không tìm thấy highlight');
    }

    const previousRuleScore = Number(highlightScore.ruleScore);
    const previousAiScore = Number(highlightScore.aiScore);
    const previousFinalScore = Number(highlightScore.finalScore);
    const previousPassedThreshold = highlightScore.passedThreshold;

    const nextRuleScore = this.normalizeScore(updateHighlightOverrideDto.ruleScore ?? previousRuleScore);
    const nextAiScore = this.normalizeScore(updateHighlightOverrideDto.aiScore ?? previousAiScore);

    const nextFinalScore =
      updateHighlightOverrideDto.finalScore !== undefined
        ? this.normalizeScore(updateHighlightOverrideDto.finalScore)
        : updateHighlightOverrideDto.ruleScore !== undefined || updateHighlightOverrideDto.aiScore !== undefined
          ? this.normalizeScore(nextRuleScore * 0.7 + nextAiScore * 0.3)
          : previousFinalScore;

    const threshold = this.resolveHighlightThreshold();
    const nextPassedThreshold =
      updateHighlightOverrideDto.passedThreshold ?? nextFinalScore >= threshold;

    const [updatedHighlightScore] = await this.prismaService.$transaction([
      this.prismaService.highlightScore.update({
        where: {
          id: highlightScore.id,
        },
        data: {
          ruleScore: nextRuleScore,
          aiScore: nextAiScore,
          finalScore: nextFinalScore,
          passedThreshold: nextPassedThreshold,
          isManualOverride: true,
          scoredAt: new Date(),
        },
        include: {
          article: {
            select: {
              id: true,
              slug: true,
              title: true,
            },
          },
        },
      }),
      this.prismaService.auditLog.create({
        data: {
          actorUserId,
          resource: 'highlights',
          action: 'highlights.manual_override',
          resourceId: highlightScore.id.toString(),
          metadata: {
            articleId: highlightScore.article.id.toString(),
            articleSlug: highlightScore.article.slug,
            oldValues: {
              ruleScore: previousRuleScore,
              aiScore: previousAiScore,
              finalScore: previousFinalScore,
              passedThreshold: previousPassedThreshold,
            },
            newValues: {
              ruleScore: nextRuleScore,
              aiScore: nextAiScore,
              finalScore: nextFinalScore,
              passedThreshold: nextPassedThreshold,
              isManualOverride: true,
            },
            threshold,
            note: updateHighlightOverrideDto.note,
          },
        },
      }),
    ]);

    return {
      id: updatedHighlightScore.id.toString(),
      article: {
        id: updatedHighlightScore.article.id.toString(),
        slug: updatedHighlightScore.article.slug,
        title: updatedHighlightScore.article.title,
      },
      ruleScore: Number(updatedHighlightScore.ruleScore),
      aiScore: Number(updatedHighlightScore.aiScore),
      finalScore: Number(updatedHighlightScore.finalScore),
      passedThreshold: updatedHighlightScore.passedThreshold,
      isManualOverride: updatedHighlightScore.isManualOverride,
      scoredAt: updatedHighlightScore.scoredAt.toISOString(),
    };
  }

  private resolveHighlightThreshold(): number {
    const configured = process.env.HIGHLIGHT_SCORE_THRESHOLD;
    const parsed = configured ? Number.parseFloat(configured) : Number.NaN;

    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 10) {
      return parsed;
    }

    return 7.5;
  }

  private normalizeScore(value: number): number {
    return Number(Math.min(10, Math.max(0, value)).toFixed(2));
  }

  private parseBigInt(value: string, errorMessage: string): bigint {
    try {
      return BigInt(value);
    } catch {
      throw new BadRequestException(errorMessage);
    }
  }
}