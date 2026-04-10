import { Worker, Job } from 'bullmq';
import { WidgetsService } from '../../../cms-api/src/widgets/widgets.service';

export const WIDGET_SYNC_QUEUE_NAME = 'widget-sync-queue';
export const WIDGET_SYNC_JOB_NAME = 'sync-all-widgets';

export class WidgetSyncWorker {
  private readonly worker: Worker;
  private readonly widgetsService: WidgetsService;

  constructor() {
    this.widgetsService = new WidgetsService();
    this.worker = new Worker(
      WIDGET_SYNC_QUEUE_NAME,
      async (job: Job) => {
        if (job.name === WIDGET_SYNC_JOB_NAME) {
          await this.widgetsService.syncAll();
        }
      },
      {
        connection: {
          host: process.env.REDIS_HOST ?? '127.0.0.1',
          port: Number.parseInt(process.env.REDIS_PORT ?? '6379', 10),
          password: process.env.REDIS_PASSWORD || undefined,
        },
        concurrency: 1,
      },
    );

    this.worker.on('completed', (job) => {
      console.info(`[workers] Widget sync job ${job.id} completed`);
    });

    this.worker.on('failed', (job, err) => {
      console.error(`[workers] Widget sync job ${job?.id} failed:`, err.message);
    });
  }

  async close() {
    await this.worker.close();
  }
}
