/// <reference types="jest" />

import { Queue } from 'bullmq';
import {
  AI_PIPELINE_QUEUE_NAME,
  AI_SCORE_ARTICLE_JOB_NAME,
} from './ai-pipeline.constants';
import { AiPipelineService } from './ai-pipeline.service';

const addMock = jest.fn();
const closeMock = jest.fn();

jest.mock('bullmq', () => ({
  Queue: jest.fn().mockImplementation(() => ({
    add: addMock,
    close: closeMock,
  })),
}));

describe('AiPipelineService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    addMock.mockResolvedValue(undefined);
    closeMock.mockResolvedValue(undefined);

    delete process.env.REDIS_HOST;
    delete process.env.REDIS_PORT;
    delete process.env.REDIS_PASSWORD;
  });

  it('uses fallback Redis port when REDIS_PORT is invalid', () => {
    process.env.REDIS_PORT = 'not-a-number';

    new AiPipelineService();

    expect(Queue).toHaveBeenCalledWith(
      AI_PIPELINE_QUEUE_NAME,
      expect.objectContaining({
        connection: expect.objectContaining({
          host: '127.0.0.1',
          port: 6379,
        }),
      }),
    );
  });

  it('creates deterministic job id from valid publishedAt timestamp', async () => {
    const service = new AiPipelineService();
    const publishedAt = '2026-04-08T10:00:00.000Z';

    await service.enqueueScoreArticleJob({
      articleId: '101',
      publishedAt,
      triggerUserId: '501',
    });

    expect(addMock).toHaveBeenCalledWith(
      AI_SCORE_ARTICLE_JOB_NAME,
      expect.objectContaining({ articleId: '101' }),
      expect.objectContaining({
        attempts: 4,
        jobId: `${AI_SCORE_ARTICLE_JOB_NAME}-101-${Date.parse(publishedAt)}`,
      }),
    );
  });

  it('sanitizes publishedAt when timestamp parsing fails', async () => {
    const service = new AiPipelineService();
    const invalidPublishedAt = 'not-a-date';

    await service.enqueueScoreArticleJob({
      articleId: '102',
      publishedAt: invalidPublishedAt,
      triggerUserId: '502',
    });

    expect(addMock).toHaveBeenCalledWith(
      AI_SCORE_ARTICLE_JOB_NAME,
      expect.objectContaining({ articleId: '102' }),
      expect.objectContaining({
        jobId: `${AI_SCORE_ARTICLE_JOB_NAME}-102-${invalidPublishedAt}`,
      }),
    );
  });

  it('closes queue on module destroy', async () => {
    const service = new AiPipelineService();

    await service.onModuleDestroy();

    expect(closeMock).toHaveBeenCalledTimes(1);
  });
});
