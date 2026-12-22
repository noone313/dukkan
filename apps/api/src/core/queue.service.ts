import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PgBoss } from 'pg-boss';
import { storeSettings } from '@dukkan/db';
import { eq } from '@dukkan/db';
import { DB, type DbHandle } from './db.module';
import { cleanupAbandonedCarts } from './abandoned-cleanup';
import { MailerService } from './mailer.service';
import { webhookSignature } from '../common/utils';
import { assertPublicHttpUrl, UnsafeUrlError } from '../common/ssrf';

export interface EmailJob {
  type: 'order-confirmation' | 'order-status';
  to: string;
  payload: Record<string, unknown>;
  statusLabel?: string;
}

export interface WebhookJob {
  storeId: string;
  event: string;
  data: Record<string, unknown>;
}

interface OrderCreatedJob {
  email: EmailJob;
  webhooks: WebhookJob[];
}

const EMAIL_QUEUE = 'emails';
const WEBHOOK_QUEUE = 'webhooks';
const ORDER_QUEUE = 'orders';
const ABANDONED_CLEANUP_QUEUE = 'abandoned-cleanup';

/**
 * Background jobs on PostgreSQL (pg-boss). Removes the Redis dependency while
 * keeping retries with exponential backoff for emails, webhooks and order jobs.
 */
@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private boss: PgBoss | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly mailer: MailerService,
    @Inject(DB) private readonly handle: DbHandle,
  ) {}

  async onModuleInit() {
    const connectionString = this.config.get<string>('DATABASE_URL');
    if (!connectionString) {
      this.logger.warn('DATABASE_URL missing — background jobs disabled');
      return;
    }
    try {
      const boss = new PgBoss({ connectionString, schema: 'pgboss' });
      boss.on('error', (err) => this.logger.warn(`pg-boss: ${(err as Error).message}`));
      await boss.start();
      this.boss = boss;

      await boss.createQueue(EMAIL_QUEUE);
      await boss.createQueue(WEBHOOK_QUEUE);
      await boss.createQueue(ORDER_QUEUE);
      await boss.createQueue(ABANDONED_CLEANUP_QUEUE);

      await boss.work<EmailJob>(EMAIL_QUEUE, async (jobs) => {
        for (const job of jobs) await this.handleEmail(job.data);
      });
      await boss.work<WebhookJob>(WEBHOOK_QUEUE, async (jobs) => {
        for (const job of jobs) await this.deliverWebhook(job.data);
      });
      await boss.work<OrderCreatedJob>(ORDER_QUEUE, async (jobs) => {
        for (const job of jobs) {
          await this.handleEmail(job.data.email);
          for (const webhook of job.data.webhooks) await this.deliverWebhook(webhook);
        }
      });
      await boss.work(ABANDONED_CLEANUP_QUEUE, async () => {
        await cleanupAbandonedCarts(this.handle.db);
      });
      await boss.schedule(ABANDONED_CLEANUP_QUEUE, '0 3 * * *');
    } catch (err) {
      this.boss = null;
      this.logger.warn(`background jobs unavailable: ${(err as Error).message}`);
    }
  }

  private async handleEmail(job: EmailJob) {
    if (job.type === 'order-confirmation') {
      await this.mailer.sendOrderConfirmation(job.payload as never);
    } else {
      await this.mailer.sendStatusUpdate(job.payload as never, job.statusLabel ?? '');
    }
  }

  private async deliverWebhook(job: WebhookJob) {
    const [settings] = await this.handle.db
      .select({ webhookUrl: storeSettings.webhookUrl })
      .from(storeSettings)
      .where(eq(storeSettings.storeId, job.storeId))
      .limit(1);
    const rawUrl = settings?.webhookUrl;
    if (!rawUrl) return;
    let url: URL;
    try {
      // FIX(A11): re-check at delivery time (DNS can change) and refuse redirects.
      url = await assertPublicHttpUrl(rawUrl);
    } catch (err) {
      if (err instanceof UnsafeUrlError) {
        this.logger.warn(`webhook skipped for store ${job.storeId}: ${err.message}`);
        return;
      }
      throw err;
    }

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
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`webhook responded ${res.status}`);
  }

  private async send(queue: string, data: object, retryLimit: number) {
    if (!this.boss) return false;
    await this.boss.send(queue, data, { retryLimit, retryDelay: 5, retryBackoff: true });
    return true;
  }

  async enqueueOrderEmail(job: EmailJob) {
    try {
      if (!(await this.send(EMAIL_QUEUE, job, 2))) await this.handleEmail(job);
    } catch (err) {
      this.logger.warn(`email queue failed, sending inline: ${(err as Error).message}`);
      await this.handleEmail(job).catch((e) => this.logger.error(`email failed: ${(e as Error).message}`));
    }
  }

  async enqueueWebhook(job: WebhookJob) {
    try {
      if (!(await this.send(WEBHOOK_QUEUE, job, 4))) await this.deliverWebhook(job);
    } catch (err) {
      this.logger.warn(`webhook queue failed: ${(err as Error).message}`);
    }
  }

  async enqueueOrderCreated(job: OrderCreatedJob) {
    try {
      if (!(await this.send(ORDER_QUEUE, job, 2))) {
        await this.handleEmail(job.email);
        for (const webhook of job.webhooks) await this.deliverWebhook(webhook);
      }
    } catch (err) {
      this.logger.warn(`order queue failed: ${(err as Error).message}`);
    }
  }

  async onModuleDestroy() {
    try {
      await this.boss?.stop({ graceful: true });
    } catch {
      /* ignore */
    }
  }
}
