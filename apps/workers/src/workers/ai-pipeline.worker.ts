import { PrismaClient } from '@prisma/client';
import { Job, Queue, Worker } from 'bullmq';
import {
  AI_PIPELINE_QUEUE_NAME,
  AI_SCORE_ARTICLE_JOB_NAME,
  AI_SUMMARIZE_ARTICLE_JOB_NAME,
  AI_WEIGHT,
  DEFAULT_SCORE_THRESHOLD,
  RULE_WEIGHT,
  ScoreArticleJobData,
  SummarizeArticleJobData,
} from '../constants';
import { HighlightCacheService } from '../services/highlight-cache.service';
import { OllamaService } from '../services/ollama.service';
import { clampScore, roundTwoDecimals, stripHtml } from '../services/text.util';

export class AiPipelineWorker {
  private readonly worker: Worker;
  private readonly queue: Queue<SummarizeArticleJobData>;
  private readonly threshold: number;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly ollamaService: OllamaService,
    private readonly highlightCacheService: HighlightCacheService,
  ) {
    const connection = {
      host: process.env.REDIS_HOST ?? '127.0.0.1',
      port: this.parseInteger(process.env.REDIS_PORT, 6379),
      password: process.env.REDIS_PASSWORD || undefined,
    };

    this.threshold = this.parseFloat(process.env.HIGHLIGHT_SCORE_THRESHOLD, DEFAULT_SCORE_THRESHOLD);

    this.queue = new Queue<SummarizeArticleJobData>(AI_PIPELINE_QUEUE_NAME, {
      connection,
    });

    this.worker = new Worker(
      AI_PIPELINE_QUEUE_NAME,
      async (job) => {
        if (job.name === AI_SCORE_ARTICLE_JOB_NAME) {
          return this.processScoreJob(job as Job<ScoreArticleJobData>);
        }

        if (job.name === AI_SUMMARIZE_ARTICLE_JOB_NAME) {
          return this.processSummaryJob(job as Job<SummarizeArticleJobData>);
        }

        throw new Error(`Unsupported job type: ${job.name}`);
      },
      {
        connection,
        concurrency: this.parseInteger(process.env.AI_PIPELINE_CONCURRENCY, 2),
      },
    );

    this.worker.on('completed', (job) => {
      console.info(`[workers] Job completed: ${job.name} (${job.id})`);
    });

    this.worker.on('failed', (job, error) => {
      console.error(`[workers] Job failed: ${job?.name} (${job?.id}) - ${error.message}`);
    });
  }

  async close(): Promise<void> {
    await this.worker.close();
    await this.queue.close();
  }

  private async processScoreJob(job: Job<ScoreArticleJobData>): Promise<void> {
    const articleId = BigInt(job.data.articleId);

    const article = await this.prisma.article.findUnique({
      where: { id: articleId },
      select: {
        id: true,
        title: true,
        excerpt: true,
        body: true,
        publishedAt: true,
        workflowStatus: true,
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
      },
    });

    if (!article) {
      console.warn(`[workers] Article ${job.data.articleId} not found for scoring`);
      return;
    }

    if (article.workflowStatus !== 'PUBLISHED') {
      console.warn(`[workers] Article ${job.data.articleId} is not published, skip scoring`);
      return;
    }

    const articleInput = {
      title: article.title,
      excerpt: article.excerpt,
      body: article.body,
      categoryCount: article.articleCategories.length,
      tagCount: article.articleTags.length,
    };

    const ruleScore = this.computeRuleScore(
      article.title,
      article.body,
      article.publishedAt,
      article.articleCategories.length,
      article.articleTags.length,
    );

    const aiScoreResult = await this.ollamaService.scoreArticle(articleInput);
    const finalScore = roundTwoDecimals(RULE_WEIGHT * ruleScore + AI_WEIGHT * aiScoreResult.score);
    const passedThreshold = finalScore >= this.threshold;

    const highlightScore = await (
      this.prisma as unknown as {
        highlightScore: {
          create: (args: unknown) => Promise<{ id: bigint }>;
        };
      }
    ).highlightScore.create({
      data: {
        articleId: article.id,
        ruleScore,
        aiScore: aiScoreResult.score,
        finalScore,
        passedThreshold,
      },
      select: {
        id: true,
      },
    });

    console.info(
      `[workers] Scored article ${article.id.toString()} | rule=${ruleScore} ai=${aiScoreResult.score} final=${finalScore} threshold=${this.threshold}`,
    );

    if (!passedThreshold) {
      return;
    }

    await this.queue.add(
      AI_SUMMARIZE_ARTICLE_JOB_NAME,
      {
        articleId: article.id.toString(),
        highlightScoreId: highlightScore.id.toString(),
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: 500,
        removeOnFail: 2000,
        jobId: `${AI_SUMMARIZE_ARTICLE_JOB_NAME}-${highlightScore.id.toString()}`,
      },
    );
  }

  private async processSummaryJob(job: Job<SummarizeArticleJobData>): Promise<void> {
    const highlightScoreId = BigInt(job.data.highlightScoreId);

    const highlightScore = await (
      this.prisma as unknown as {
        highlightScore: {
          findUnique: (args: unknown) => Promise<any>;
        };
      }
    ).highlightScore.findUnique({
      where: { id: highlightScoreId },
      include: {
        article: {
          select: {
            id: true,
            title: true,
            excerpt: true,
            body: true,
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
          },
        },
        summaries: {
          orderBy: {
            versionNo: 'desc',
          },
          take: 1,
          select: {
            versionNo: true,
          },
        },
      },
    });

    if (!highlightScore) {
      console.warn(`[workers] Highlight score ${job.data.highlightScoreId} not found for summary`);
      return;
    }

    const aiSummaryResult = await this.ollamaService.summarizeArticle({
      title: highlightScore.article.title,
      excerpt: highlightScore.article.excerpt,
      body: highlightScore.article.body,
      categoryCount: highlightScore.article.articleCategories.length,
      tagCount: highlightScore.article.articleTags.length,
    });

    const nextVersion = (highlightScore.summaries[0]?.versionNo ?? 0) + 1;

    await (
      this.prisma as unknown as {
        highlightSummary: {
          create: (args: unknown) => Promise<unknown>;
        };
      }
    ).highlightSummary.create({
      data: {
        highlightScoreId: highlightScore.id,
        summaryText: aiSummaryResult.summary,
        modelName: aiSummaryResult.model,
        versionNo: nextVersion,
      },
    });

    await this.highlightCacheService.refreshHomeHighlights();

    console.info(
      `[workers] Summary stored for highlightScore ${highlightScore.id.toString()} with model ${aiSummaryResult.model}`,
    );
  }

  private computeRuleScore(
    title: string,
    body: string,
    publishedAt: Date | null,
    categoryCount: number,
    tagCount: number,
  ): number {
    const words = stripHtml(body)
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0);

    const bodyScore = clampScore(words.length / 120);

    const titleLength = title
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 0).length;
    const titleScore = clampScore((titleLength / 14) * 10);

    const publishedTs = publishedAt ? publishedAt.getTime() : Date.now();
    const elapsedHours = Math.max(0, (Date.now() - publishedTs) / (1000 * 60 * 60));
    const freshnessScore = clampScore(10 - elapsedHours * 0.2);

    const taxonomyScore = clampScore(Math.min(10, categoryCount * 2 + tagCount * 0.6));

    const blended =
      bodyScore * 0.4 +
      titleScore * 0.2 +
      freshnessScore * 0.3 +
      taxonomyScore * 0.1;

    return roundTwoDecimals(clampScore(blended));
  }

  private parseInteger(input: string | undefined, fallback: number): number {
    const parsed = Number.parseInt(input ?? '', 10);
    if (Number.isNaN(parsed)) {
      return fallback;
    }

    return parsed;
  }

  private parseFloat(input: string | undefined, fallback: number): number {
    const parsed = Number.parseFloat(input ?? '');
    if (Number.isNaN(parsed)) {
      return fallback;
    }

    return parsed;
  }
}
