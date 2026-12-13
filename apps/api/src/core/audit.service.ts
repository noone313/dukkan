import { Inject, Injectable } from '@nestjs/common';
import { auditLog } from '@dukkan/db';
import { DB, type DbHandle } from './db.module';

export interface AuditEntry {
  storeId?: string | null;
  actorId?: string | null;
  actorEmail: string;
  action: string;
  entity?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(@Inject(DB) private readonly handle: DbHandle) {}

  async log(entry: AuditEntry): Promise<void> {
    try {
      await this.handle.db.insert(auditLog).values({
        storeId: entry.storeId ?? null,
        actorId: entry.actorId ?? null,
        actorEmail: entry.actorEmail,
        action: entry.action,
        entity: entry.entity ?? '',
        entityId: entry.entityId ?? '',
        meta: entry.meta ?? {},
      });
    } catch {
      /* audit must never break the request */
    }
  }
}
