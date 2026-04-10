import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { JobsOptions, Queue } from 'bullmq';
import {
  AI_PIPELINE_QUEUE_NAME,
  AI_SCORE_ARTICLE_JOB_NAME,
} from './ai-pipeline.constants';

export interface ScoreArticleJobData {
  articleId: string;
  publishedAt: string;
  triggerUserId: string;
}

@Injectable()
export class AiPipelineService implements OnModuleDestroy {
  private readonly logger = new Logger(AiPipelineService.name);
  private readonly queue: Queue<ScoreArticleJobData>;

  constructor() {
    this.queue = new Queue<ScoreArticleJobData>(AI_PIPELINE_QUEUE_NAME, {
      connection: {
        host: process.env.REDIS_HOST ?? '127.0.0.1',
        port: this.parseInteger(process.env.REDIS_PORT, 6379),
        password: process.env.REDIS_PASSWORD || undefined,
      },
      defaultJobOptions: {
        removeOnComplete: 500,
        removeOnFail: 2000,
      },
    });
  }

  async enqueueScoreArticleJob(jobData: ScoreArticleJobData): Promise<void> {
    const publishedAtEpoch = Date.parse(jobData.publishedAt);
    const publishedAtToken = Number.isNaN(publishedAtEpoch)
      ? jobData.publishedAt.replace(/[^a-zA-Z0-9_-]/g, '-')
      : String(publishedAtEpoch);

    const options: JobsOptions = {
      attempts: 4,
      backoff: {
        type: 'exponential',
        delay: 1500,
      },
      jobId: `${AI_SCORE_ARTICLE_JOB_NAME}-${jobData.articleId}-${publishedAtToken}`,
    };

    await this.queue.add(AI_SCORE_ARTICLE_JOB_NAME, jobData, options);

    this.logger.log(
      `Da them job cham diem AI cho bai viet ${jobData.articleId}`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
  }

  private parseInteger(input: string | undefined, fallback: number): number {
    const parsed = Number.parseInt(input ?? '', 10);
    if (Number.isNaN(parsed)) {
      return fallback;
    }

    return parsed;
  }
}
