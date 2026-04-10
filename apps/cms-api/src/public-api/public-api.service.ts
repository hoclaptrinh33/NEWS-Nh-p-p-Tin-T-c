import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Redis } from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { ListPublicArticlesDto } from './dto/list-public-articles.dto';

type PublicWidgetPayload = {
  weather: {
    location: string;
    temperatureC: number;
    condition: string;
    iconCode?: string;
    humidity?: number;
    tempMinC?: number;
    tempMaxC?: number;
    aqi?: number;
    forecast3d?: Array<{
      label: string;
      minC: number;
      maxC: number;
      condition: string;
      iconCode?: string;
    }>;
    locations?: Array<{
      location: string;
      temperatureC: number;
      condition: string;
      iconCode?: string;
      humidity?: number;
      tempMinC?: number;
      tempMaxC?: number;
      aqi?: number;
      updatedAt: string;
    }>;
    updatedAt: string;
    source?: {
      provider: string;
      attribution: string;
      url?: string;
    };
  };
  finance: {
    usdToVnd: number;
    usdBuyVnd?: number;
    usdSellVnd?: number;
    goldSjc: number;
    goldBuyVnd?: number;
    goldSellVnd?: number;
    goldBtmcBuy?: number | null;
    goldBtmcSell?: number | null;
    goldBtmcWorld?: number | null;
    goldName?: string;
    goldObservedAt?: string | null;
    updatedAt: string;
    source?: {
      provider: string;
      attribution: string;
      exchangeRateUrl?: string;
      goldUrl?: string;
    };
  };
  stocks: {
    vnindex: number;
    hnxIndex: number;
    changedPercent: number;
    liquidityValueVndBillion?: number;
    breadthUp?: number;
    breadthDown?: number;
    breadthFlat?: number;
    topMovers?: string[];
    updatedAt: string;
    source?: {
      provider: string;
      attribution: string;
      marketSource?: string;
      url?: string;
    };
  };
  crypto: {
    btcUsd: number;
    ethUsd: number;
    updatedAt: string;
    source?: {
      provider: string;
      attribution: string;
      url?: string;
    };
  };
};

@Injectable()
export class PublicApiService {
  private readonly redis: Redis;
  private readonly categoryAliasMap: Record<string, string[]> = {
    'thoi-su': ['thoi-su', 'xa-hoi', 'the-gioi', 'phap-luat'],
    'kinh-te': ['kinh-te', 'cong-nghe', 'khoa-hoc'],
    'do-thi': ['do-thi', 'doi-song', 'nha-dat', 'van-hoa', 'y-te'],
  };

  constructor(private readonly prisma: PrismaService) {
    this.redis = new Redis({
      host: process.env.REDIS_HOST ?? '127.0.0.1',
      port: Number.parseInt(process.env.REDIS_PORT ?? '6379', 10),
      password: process.env.REDIS_PASSWORD || undefined,
    });
  }

  async getHomeData(limitPerBlock = 8) {
    const safeLimitPerBlock = Math.min(Math.max(limitPerBlock, 2), 12);
    const highlights = await this.getHighlights(7);
    const widgets = await this.getWidgets();
    const highlightedArticleIds = new Set(highlights.map((item) => String(item.articleId)));
    const usedArticleIds = new Set<string>(highlightedArticleIds);

    const preferredBlocks = [
      { id: 'thoi-su', title: 'Thời sự', slug: 'thoi-su' },
      { id: 'kinh-te', title: 'Kinh tế', slug: 'kinh-te' },
      { id: 'do-thi', title: 'Đô thị', slug: 'do-thi' },
    ];

    const curatedBlocks: Array<{
      id: string;
      title: string;
      slug: string;
      articles: ReturnType<PublicApiService['formatArticle']>[];
    }> = [];

    for (const block of preferredBlocks) {
      const articles = await this.pickHomeBlockArticles(
        this.resolveCategorySlugCandidates(block.slug),
        safeLimitPerBlock,
        usedArticleIds,
      );

      if (articles.length > 0) {
        curatedBlocks.push({
          id: block.id,
          title: block.title,
          slug: block.slug,
          articles,
        });
      }
    }

    const publishedCounts = await this.prisma.articleCategory.groupBy({
      by: ['categoryId'],
      where: {
        article: {
          workflowStatus: 'PUBLISHED',
        },
      },
      _count: {
        _all: true,
      },
    });

    const publishedCountByCategoryId = new Map(
      publishedCounts.map((row) => [row.categoryId.toString(), row._count._all]),
    );

    const activeCategoryIds = publishedCounts.map((row) => row.categoryId);
    const activeCategories = activeCategoryIds.length
      ? await this.prisma.category.findMany({
          where: {
            id: {
              in: activeCategoryIds,
            },
          },
          select: {
            id: true,
            name: true,
            slug: true,
          },
        })
      : [];

    const reservedSlugs = new Set(
      preferredBlocks.flatMap((block) => this.resolveCategorySlugCandidates(block.slug)),
    );

    const dynamicCategories = activeCategories
      .filter((category) => !reservedSlugs.has(category.slug))
      .sort((left, right) => {
        const rightCount = publishedCountByCategoryId.get(right.id.toString()) ?? 0;
        const leftCount = publishedCountByCategoryId.get(left.id.toString()) ?? 0;

        if (rightCount !== leftCount) {
          return rightCount - leftCount;
        }

        return left.name.localeCompare(right.name, 'vi');
      })
      .slice(0, 8);

    const dynamicBlocks = await Promise.all(
      dynamicCategories.map(async (category) => {
        const articles = await this.pickHomeBlockArticles(
          [category.slug],
          safeLimitPerBlock,
          usedArticleIds,
        );

        return {
          id: category.id.toString(),
          title: category.name,
          slug: category.slug,
          articles,
        };
      }),
    );

    return {
      highlights,
      blocks: [...curatedBlocks, ...dynamicBlocks].filter((block) => block.articles.length > 0),
      widgets,
      trendingTags: (await this.prisma.tag.findMany({ take: 10 })).map(t => ({
        id: Number(t.id),
        name: t.name,
        slug: t.slug,
      })),
    };
  }

  async listArticles(listPublicArticlesDto: ListPublicArticlesDto) {
    const page = listPublicArticlesDto.page ?? 1;
    const pageSize = listPublicArticlesDto.pageSize ?? 10;
    const skip = (page - 1) * pageSize;

    const where: Prisma.ArticleWhereInput = {
      workflowStatus: 'PUBLISHED',
    };

    const normalizedQuery = (listPublicArticlesDto.q ?? '').trim();
    if (normalizedQuery) {
      const normalizedSlugQuery = this.slugify(normalizedQuery);

      where.OR = [
        {
          title: {
            contains: normalizedQuery,
            mode: 'insensitive',
          },
        },
        {
          excerpt: {
            contains: normalizedQuery,
            mode: 'insensitive',
          },
        },
      ];

      if (normalizedSlugQuery) {
        where.OR.push({
          slug: {
            contains: normalizedSlugQuery,
            mode: 'insensitive',
          },
        });
      }
    }

    const normalizedCategory = (listPublicArticlesDto.category ?? '').trim();
    if (normalizedCategory) {
      const categorySlugs = this.resolveCategorySlugCandidates(normalizedCategory);

      where.articleCategories = {
        some: {
          category: {
            slug: {
              in: categorySlugs,
            },
          },
        },
      };
    }

    if (listPublicArticlesDto.from || listPublicArticlesDto.to) {
      where.publishedAt = {
        ...(listPublicArticlesDto.from
          ? {
              gte: new Date(listPublicArticlesDto.from),
            }
          : {}),
        ...(listPublicArticlesDto.to
          ? {
              lte: new Date(listPublicArticlesDto.to),
            }
          : {}),
      };
    }

    const [totalItems, articles] = await this.prisma.$transaction([
      this.prisma.article.count({ where }),
      this.prisma.article.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: {
          publishedAt: 'desc',
        },
        include: {
          articleCategories: {
            include: {
              category: true,
            },
          },
          articleTags: {
            include: {
              tag: true,
            },
          },
          articleMedia: {
            include: {
              mediaAsset: true,
            },
            take: 1,
          },
        },
      }),
    ]);

    const items = articles.map((article) => this.formatArticle(article));
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);

    return {
      query: normalizedQuery,
      filters: {
        q: normalizedQuery,
        category: normalizedCategory,
        from: listPublicArticlesDto.from ?? '',
        to: listPublicArticlesDto.to ?? '',
        page,
        pageSize,
      },
      // Keep both keys for backward compatibility during FE migration.
      items,
      results: items,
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

  async getHighlights(limit = 7) {
    const safeLimit = Math.min(Math.max(limit, 1), 20);

    const highlightScores = await this.prisma.highlightScore.findMany({
      where: {
        passedThreshold: true,
        article: {
          workflowStatus: 'PUBLISHED',
        },
      },
      orderBy: [
        {
          finalScore: 'desc',
        },
        {
          scoredAt: 'desc',
        },
      ],
      take: safeLimit,
      include: {
        article: {
          include: {
            articleCategories: {
              include: {
                category: true,
              },
            },
            articleTags: {
              include: {
                tag: true,
              },
            },
            articleMedia: {
              include: {
                mediaAsset: true,
              },
              take: 1,
            },
          },
        },
        summaries: {
          orderBy: {
            versionNo: 'desc',
          },
          take: 1,
        },
      },
    });

    if (!highlightScores.length) {
      const fallbackArticles = await this.prisma.article.findMany({
        where: {
          workflowStatus: 'PUBLISHED',
        },
        orderBy: {
          publishedAt: 'desc',
        },
        take: safeLimit,
      });

      return fallbackArticles.map((article) => ({
        id: Number(article.id),
        articleId: Number(article.id),
        slug: article.slug,
        title: article.title,
        summary: this.buildFallbackSummary(article.excerpt, article.body),
        score: 0,
        coverImageUrl: this.resolveCoverImageUrl(article),
        categoryName: 'Tin tức',
        categorySlug: 'tin-tuc',
        publishedAt: article.publishedAt?.toISOString() ?? article.updatedAt.toISOString(),
      }));
    }

    return highlightScores.map((highlightScore) => {
      const normalizedSummary = this.normalizeGeneratedSummary(highlightScore.summaries[0]?.summaryText);

      return {
        id: Number(highlightScore.id),
        articleId: Number(highlightScore.articleId),
        slug: highlightScore.article.slug,
        title: highlightScore.article.title,
        summary:
          normalizedSummary ??
          this.buildFallbackSummary(highlightScore.article.excerpt, highlightScore.article.body),
        score: Number(highlightScore.finalScore),
        coverImageUrl: this.resolveCoverImageUrl(highlightScore.article),
        categoryName: highlightScore.article.articleCategories?.[0]?.category.name ?? 'Tin tức',
        categorySlug: highlightScore.article.articleCategories?.[0]?.category.slug ?? 'tin-tuc',
        publishedAt:
          highlightScore.article.publishedAt?.toISOString() ?? highlightScore.article.updatedAt.toISOString(),
      };
    });
  }

  async getWidgets(): Promise<PublicWidgetPayload> {
    const nowIso = new Date().toISOString();

    const [weatherRaw, financeRaw, stocksRaw, cryptoRaw] = await Promise.all([
      this.redis.get('widget:weather:latest'),
      this.redis.get('widget:finance:latest'),
      this.redis.get('widget:stocks:latest'),
      this.redis.get('widget:crypto:latest'),
    ]);

    return {
      weather: weatherRaw
        ? JSON.parse(weatherRaw)
        : {
            location: 'Hà Nội',
            temperatureC: 28,
            condition: 'Nắng nhẹ',
            iconCode: '02d',
            humidity: 78,
            tempMinC: 24,
            tempMaxC: 35,
            aqi: 96,
            forecast3d: [
              {
                label: 'Thứ sáu',
                minC: 24,
                maxC: 34,
                condition: 'Mây thay đổi',
                iconCode: '03d',
              },
              {
                label: 'Thứ bảy',
                minC: 25,
                maxC: 35,
                condition: 'Có nắng',
                iconCode: '02d',
              },
              {
                label: 'Chủ nhật',
                minC: 24,
                maxC: 33,
                condition: 'Mưa rào nhẹ',
                iconCode: '10d',
              },
            ],
            locations: [
              {
                location: 'Hà Nội',
                temperatureC: 28,
                condition: 'Nắng nhẹ',
                iconCode: '02d',
                humidity: 78,
                tempMinC: 24,
                tempMaxC: 35,
                aqi: 96,
                updatedAt: nowIso,
              },
              {
                location: 'Đà Nẵng',
                temperatureC: 30,
                condition: 'Có mây',
                iconCode: '03d',
                humidity: 72,
                tempMinC: 26,
                tempMaxC: 34,
                aqi: 78,
                updatedAt: nowIso,
              },
              {
                location: 'TP.HCM',
                temperatureC: 31,
                condition: 'Mây thưa',
                iconCode: '02d',
                humidity: 74,
                tempMinC: 27,
                tempMaxC: 35,
                aqi: 121,
                updatedAt: nowIso,
              },
            ],
            updatedAt: nowIso,
            source: {
              provider: 'Fallback',
              attribution: 'Dữ liệu đang dùng fallback nội bộ',
            },
          },
      finance: financeRaw
        ? JSON.parse(financeRaw)
        : {
            usdToVnd: 25450,
            usdBuyVnd: 25410,
            usdSellVnd: 25490,
            goldSjc: 89000000,
            goldBuyVnd: 88600000,
            goldSellVnd: 89400000,
            updatedAt: nowIso,
            source: {
              provider: 'Fallback',
              attribution: 'Dữ liệu đang dùng fallback nội bộ',
            },
          },
      stocks: stocksRaw
        ? JSON.parse(stocksRaw)
        : {
            vnindex: 1298.55,
            hnxIndex: 247.2,
            changedPercent: 0.46,
            liquidityValueVndBillion: 15200,
            breadthUp: 268,
            breadthDown: 179,
            breadthFlat: 64,
            topMovers: ['VCB +1.8%', 'FPT +1.2%', 'VHM +1.1%'],
            updatedAt: nowIso,
            source: {
              provider: 'Fallback',
              attribution: 'Dữ liệu đang dùng fallback nội bộ',
            },
          },
      crypto: cryptoRaw
        ? JSON.parse(cryptoRaw)
        : {
            btcUsd: 72100,
            ethUsd: 3620,
            updatedAt: nowIso,
            source: {
              provider: 'Fallback',
              attribution: 'Dữ liệu đang dùng fallback nội bộ',
            },
          },
    };
  }

  async getArticleBySlug(slug: string) {
    const article = await this.prisma.article.findFirst({
      where: {
        slug,
        workflowStatus: 'PUBLISHED',
      },
      include: {
        author: true,
        articleCategories: { include: { category: true } },
        articleTags: { include: { tag: true } },
        articleMedia: {
          include: {
            mediaAsset: true,
          },
          take: 1,
        },
      },
    });

    if (!article) {
      throw new NotFoundException('Không tìm thấy bài viết hoặc bài viết chưa được xuất bản.');
    }

    const firstTagId = article.articleTags[0]?.tagId;
    let related: any[] = [];

    if (firstTagId) {
      const relatedRels = await this.prisma.articleTag.findMany({
        where: {
          tagId: firstTagId,
          articleId: { not: article.id },
          article: { workflowStatus: 'PUBLISHED' },
        },
        take: 4,
        include: {
          article: {
            include: {
              articleCategories: {
                include: {
                  category: true,
                },
              },
              articleTags: {
                include: {
                  tag: true,
                },
              },
              articleMedia: {
                include: {
                  mediaAsset: true,
                },
                take: 1,
              },
            },
          },
        },
        orderBy: { article: { publishedAt: 'desc' } },
      });

      related = relatedRels.map((item) => item.article);
    }

    return {
      article: this.formatArticle(article),
      relatedByTag: related.map((item) => this.formatArticle(item)),
      breadcrumb: [
        { label: 'Trang chủ', href: '/' },
        {
          label: article.articleCategories[0]?.category.name || 'Tin tức',
          href: `/chuyen-muc/${article.articleCategories[0]?.category.slug || 'tin-tuc'}`,
        },
        {
          label: article.title,
          href: `/tin-tuc/${article.slug}`,
        },
      ],
      authorProfile: {
        id: Number(article.author.id),
        name: article.author.fullName,
        title: 'Biên tập viên',
      },
    };
  }

  private formatArticle(a: any) {
    return {
      id: Number(a.id),
      slug: a.slug,
      title: a.title,
      excerpt: a.excerpt,
      body: a.body,
      coverImageUrl: this.resolveCoverImageUrl(a),
      publishedAt: a.publishedAt?.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
      categoryName: a.articleCategories?.[0]?.category.name || 'Chưa phân loại',
      categorySlug: a.articleCategories?.[0]?.category.slug || 'chua-phan-loai',
      tags: a.articleTags?.map((t: any) => ({
        id: Number(t.tag.id),
        name: t.tag.name,
        slug: t.tag.slug,
      })) || [],
    };
  }

  private resolveCoverImageUrl(article: {
    articleMedia?: Array<{ mediaAsset?: { fileUrl?: string | null } | null }>;
    body?: string | null;
  }): string | null {
    const mediaUrl = article.articleMedia?.[0]?.mediaAsset?.fileUrl;
    if (typeof mediaUrl === 'string' && mediaUrl.trim().length > 0) {
      return mediaUrl.trim();
    }

    return this.extractFirstImageUrlFromHtml(article.body);
  }

  private extractFirstImageUrlFromHtml(html: string | null | undefined): string | null {
    if (!html || typeof html !== 'string') {
      return null;
    }

    const matchedSrc = html.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
    if (!matchedSrc) {
      return null;
    }

    const normalized = matchedSrc.trim().replace(/&amp;/g, '&');
    return normalized.length > 0 ? normalized : null;
  }

  private buildFallbackSummary(excerpt: string | null, body: string): string {
    const source = (excerpt && excerpt.trim().length > 0 ? excerpt : body) ?? '';
    const normalized = source.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    if (!normalized) {
      return 'Tóm tắt bài viết đang cập nhật...';
    }

    return normalized.slice(0, 260);
  }

  private resolveCategorySlugCandidates(slug: string): string[] {
    const normalized = this.slugify(slug);
    if (!normalized) {
      return [];
    }

    const aliases = this.categoryAliasMap[normalized] ?? [];
    return Array.from(new Set([normalized, ...aliases]));
  }

  private async pickHomeBlockArticles(
    categorySlugs: string[],
    limitPerBlock: number,
    usedArticleIds: Set<string>,
  ) {
    const normalizedSlugs = Array.from(
      new Set(categorySlugs.map((slug) => this.slugify(slug)).filter((slug) => slug.length > 0)),
    );

    if (normalizedSlugs.length === 0) {
      return [];
    }

    const excludedIds = Array.from(usedArticleIds)
      .map((rawId) => {
        try {
          return BigInt(rawId);
        } catch {
          return null;
        }
      })
      .filter((id): id is bigint => id !== null);

    const articles = await this.prisma.article.findMany({
      where: {
        workflowStatus: 'PUBLISHED',
        ...(excludedIds.length > 0
          ? {
              id: {
                notIn: excludedIds,
              },
            }
          : {}),
        articleCategories: {
          some: {
            category: {
              slug: {
                in: normalizedSlugs,
              },
            },
          },
        },
      },
      orderBy: [
        {
          publishedAt: 'desc',
        },
        {
          id: 'desc',
        },
      ],
      take: Math.max(limitPerBlock * 4, limitPerBlock),
      include: {
        articleCategories: {
          include: {
            category: true,
          },
        },
        articleTags: {
          include: {
            tag: true,
          },
        },
        articleMedia: {
          include: {
            mediaAsset: true,
          },
          take: 1,
        },
      },
    });

    const selected = [];
    for (const article of articles) {
      const key = article.id.toString();
      if (usedArticleIds.has(key)) {
        continue;
      }

      usedArticleIds.add(key);
      selected.push(this.formatArticle(article));

      if (selected.length >= limitPerBlock) {
        break;
      }
    }

    return selected;
  }

  private normalizeGeneratedSummary(summaryText: string | null | undefined): string | null {
    const cleaned = (summaryText ?? '')
      .replace(/[`*_#>]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) {
      return null;
    }

    const sentenceCandidates = cleaned
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence.length > 0);

    const metaSentenceRegex = /(duoi day|sau day|theo yeu cau|phuong an|ban tom tat|tom tat|viet dung 3|3 den 4 cau|khong suy dien)/;

    const filteredSentences = sentenceCandidates.filter((sentence, index) => {
      const normalizedSentence = this.normalizeVietnameseForMatching(sentence);

      if (index === 0 && /^(?:chao ban|duoi day|sau day|theo yeu cau|day la|toi xin|minh xin)/.test(normalizedSentence)) {
        return false;
      }

      if (metaSentenceRegex.test(normalizedSentence) && sentence.length < 220) {
        return false;
      }

      return true;
    });

    const normalized = (filteredSentences.length > 0 ? filteredSentences : sentenceCandidates)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    return normalized.length > 0 ? normalized : null;
  }

  private normalizeVietnameseForMatching(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private slugify(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
