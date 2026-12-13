import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import { storeSettings } from '@dukkan/db';
import { eq } from 'drizzle-orm';
import { DB, type DbHandle } from './db.module';
import { MailerService } from './mailer.service';
import { webhookSignature } from '../common/utils';

interface EmailJob {
  type: 'order-confirmation' | 'order-status';
  to: string;
  payload: Record<string, unknown>;
  statusLabel?: string;
}

interface WebhookJob {
  storeId: string;
  event: string;
  data: Record<string, unknown>;
}

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private emailQueue!: Queue<EmailJob>;
  private webhookQueue!: Queue<WebhookJob>;
  private emailWorker!: Worker<EmailJob>;
  private webhookWorker!: Worker<WebhookJob>;

  constructor(
    private readonly config: ConfigService,
    private readonly mailer: MailerService,
    @Inject(DB) private readonly handle: DbHandle,
  ) {}

  private connection() {
    const url = new URL(this.config.get<string>('REDIS_URL') ?? 'redis://localhost:6379');
    return { host: url.hostname, port: Number(url.port || 6379), password: url.password || undefined };
  }

  async onModuleInit() {
    const connection = this.connection();
    this.emailQueue = new Queue('emails', { connection });
    this.webhookQueue = new Queue('webhooks', { connection });

    this.emailWorker = new Worker<EmailJob>(
      'emails',
      async (job) => {
        if (job.data.type === 'order-confirmation') {
          await this.mailer.sendOrderConfirmation(job.data.payload as never);
        } else {
          await this.mailer.sendStatusUpdate(job.data.payload as never, job.data.statusLabel ?? '');
        }
      },
      { connection: this.connection() },
    );

    this.webhookWorker = new Worker<WebhookJob>(
      'webhooks',
      async (job) => {
        await this.deliverWebhook(job.data);
      },
      { connection: this.connection() },
    );

    for (const worker of [this.emailWorker, this.webhookWorker]) {
      worker.on('failed', (job, err) => {
        this.logger.warn(`queue job ${job?.id} failed: ${err.message}`);
      });
    }
  }

  private async deliverWebhook(job: WebhookJob) {
    const [settings] = await this.handle.db
      .select({ webhookUrl: storeSettings.webhookUrl })
      .from(storeSettings)
      .where(eq(storeSettings.storeId, job.storeId))
      .limit(1);
    const url = settings?.webhookUrl;
    if (!url) return;

    const body = JSON.stringify({
      event: job.event,
      createdAt: new Date().toISOString(),
      data: job.data,
    });
    const secret = `${this.config.get('JWT_ACCESS_SECRET')}:${job.storeId}`;
    const signature = webhookSignature(secret, body);

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-dukkan-event': job.event,
        'x-dukkan-signature': signature,
      },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`webhook responded ${res.status}`);
  }

  async enqueueOrderEmail(job: EmailJob) {
    try {
      await this.emailQueue.add('send', job, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 100,
      });
    } catch (err) {
      this.logger.warn(`could not enqueue email: ${(err as Error).message}`);
    }
  }

  async enqueueWebhook(job: WebhookJob) {
    try {
      await this.webhookQueue.add('deliver', job, {
        attempts: 5,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: 100,
        removeOnFail: 100,
      });
    } catch (err) {
      this.logger.warn(`could not enqueue webhook: ${(err as Error).message}`);
    }
  }

  async onModuleDestroy() {
    await Promise.allSettled([
      this.emailWorker?.close(),
      this.webhookWorker?.close(),
      this.emailQueue?.close(),
      this.webhookQueue?.close(),
    ]);
  }
}
