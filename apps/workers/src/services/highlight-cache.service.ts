import { PrismaClient } from '@prisma/client';
import IORedis from 'ioredis';
import {
  DEFAULT_HIGHLIGHT_CACHE_TTL_SECONDS,
} from '../constants';
import { buildExtractiveSummary } from './text.util';

export class HighlightCacheService {
  private readonly redisClient: IORedis;
  private readonly highlightsLimit: number;
  private readonly ttlSeconds: number;
  private readonly homeLayoutVersion: string;

  constructor(private readonly prisma: PrismaClient) {
    this.redisClient = new IORedis({
      host: process.env.REDIS_HOST ?? '127.0.0.1',
      port: this.parseInteger(process.env.REDIS_PORT, 6379),
      password: process.env.REDIS_PASSWORD || undefined,
      maxRetriesPerRequest: null,
    });

    this.highlightsLimit = this.parseInteger(process.env.HIGHLIGHTS_LIMIT, 7);
    this.ttlSeconds = this.parseInteger(
      process.env.HIGHLIGHTS_CACHE_TTL_SECONDS,
      DEFAULT_HIGHLIGHT_CACHE_TTL_SECONDS,
    );
    this.homeLayoutVersion = process.env.HOME_LAYOUT_VERSION ?? '2026.04.07';
  }

  async refreshHomeHighlights(): Promise<void> {
    const now = new Date();
    const dayStart = new Date(now);
    dayStart.setUTCHours(0, 0, 0, 0);

    const highlights = await (
      this.prisma as unknown as {
        highlightScore: {
          findMany: (args: unknown) => Promise<any[]>;
        };
      }
    ).highlightScore.findMany({
      where: {
        passedThreshold: true,
        scoredAt: {
          gte: dayStart,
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
      take: this.highlightsLimit,
      include: {
        article: {
          select: {
            id: true,
            slug: true,
            title: true,
            excerpt: true,
            body: true,
          },
        },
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
    });

    const payload = highlights.map((highlight: any) => ({
      id: Number(highlight.id),
      articleId: Number(highlight.article.id),
      slug: highlight.article.slug,
      title: highlight.article.title,
      summary:
        this.normalizeGeneratedSummary(highlight.summaries[0]?.summaryText) ??
        buildExtractiveSummary(highlight.article.excerpt ?? highlight.article.body, 4),
      score: Number(highlight.finalScore),
    }));

    const dayKey = now.toISOString().slice(0, 10);
    const versionedDailyKey = `public:home:highlights:${this.homeLayoutVersion}:${dayKey}`;
    const versionedLatestKey = `public:home:highlights:${this.homeLayoutVersion}:latest`;
    const legacyDailyKey = `home:highlights:${dayKey}`;

    const serializedPayload = JSON.stringify(payload);
    await this.redisClient.set(versionedDailyKey, serializedPayload, 'EX', this.ttlSeconds);
    await this.redisClient.set(versionedLatestKey, serializedPayload, 'EX', this.ttlSeconds);
    await this.redisClient.set(legacyDailyKey, serializedPayload, 'EX', this.ttlSeconds);
  }

  async close(): Promise<void> {
    await this.redisClient.quit();
  }

  private parseInteger(input: string | undefined, fallback: number): number {
    const parsed = Number.parseInt(input ?? '', 10);
    if (Number.isNaN(parsed)) {
      return fallback;
    }

    return parsed;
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
}
