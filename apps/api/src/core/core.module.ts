import { Global, Module } from '@nestjs/common';
import { CacheModule } from './cache.service';
import { AuditService } from './audit.service';
import { MailerService } from './mailer.service';
import { QueueService } from './queue.service';

@Global()
@Module({
  imports: [CacheModule],
  providers: [AuditService, MailerService, QueueService],
  exports: [AuditService, MailerService, QueueService, CacheModule],
})
export class CoreModule {}
