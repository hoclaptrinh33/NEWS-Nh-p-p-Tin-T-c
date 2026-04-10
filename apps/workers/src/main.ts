import { PrismaClient } from '@prisma/client';
import { Queue } from 'bullmq';
import { HighlightCacheService } from './services/highlight-cache.service';
import { OllamaService } from './services/ollama.service';
import { AiPipelineWorker } from './workers/ai-pipeline.worker';
import { WidgetSyncWorker, WIDGET_SYNC_QUEUE_NAME, WIDGET_SYNC_JOB_NAME } from './workers/widget-sync.worker';

async function bootstrap() {
  const prismaClient = new PrismaClient();
  const ollamaService = new OllamaService();
  const cacheService = new HighlightCacheService(prismaClient);
  const aiPipelineWorker = new AiPipelineWorker(
    prismaClient,
    ollamaService,
    cacheService,
  );
  const widgetSyncWorker = new WidgetSyncWorker();

  // Schedule cron job for widgets
  const widgetQueue = new Queue(WIDGET_SYNC_QUEUE_NAME, {
    connection: {
      host: process.env.REDIS_HOST ?? '127.0.0.1',
      port: Number.parseInt(process.env.REDIS_PORT ?? '6379', 10),
      password: process.env.REDIS_PASSWORD || undefined,
    },
  });

  await widgetQueue.add(
    WIDGET_SYNC_JOB_NAME,
    {},
    {
      repeat: {
        pattern: '*/15 * * * *', // Chay moi 15 phut
      },
    },
  );

  const shutdown = async (signal: string) => {
    console.info(`[workers] Received ${signal}, shutting down...`);
    await aiPipelineWorker.close();
    await widgetSyncWorker.close();
    await cacheService.close();
    await prismaClient.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });

  console.info('[workers] AI pipeline and Widget sync workers are running');
}

void bootstrap();
