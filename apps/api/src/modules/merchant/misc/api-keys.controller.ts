import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Inject,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { and, desc, eq } from '@dukkan/db';
import { z } from 'zod';
import { apiKeys, stores } from '@dukkan/db';
import { DB, type DbHandle } from '../../../core/db.module';
import { AuditService } from '../../../core/audit.service';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import { ZodPipe } from '../../../common/zod.pipe';
import { isOwner, newToken, sha256 } from '../../../common/utils';

const createSchema = z.object({ name: z.string().min(2).max(60) });

@ApiTags('merchant-api-keys')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/api-keys')
export class ApiKeysController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async list(@Req() req: ApiRequest) {
    const items = await this.handle.db
      .select({
        id: apiKeys.id,
        name: apiKeys.name,
        prefix: apiKeys.prefix,
        createdAt: apiKeys.createdAt,
        lastUsedAt: apiKeys.lastUsedAt,
      })
      .from(apiKeys)
      .where(eq(apiKeys.storeId, req.storeId!))
      .orderBy(desc(apiKeys.createdAt));
    return { items };
  }

  @Post()
  async create(@Req() req: ApiRequest, @Body(new ZodPipe(createSchema)) body: z.infer<typeof createSchema>) {
    // FIX(A11): API keys are owner-only (merchant_staff must not mint credentials).
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    const [store] = await this.handle.db.select().from(stores).where(eq(stores.id, req.storeId!)).limit(1);
    if (!store) throw new BadRequestException('STORE_NOT_FOUND');
    const raw = `dk_live_${store.slug}_${newToken(12)}`;
    const [row] = await this.handle.db
      .insert(apiKeys)
      .values({ storeId: req.storeId!, name: body.name, keyHash: sha256(raw), prefix: raw.slice(0, 16) })
      .returning({ id: apiKeys.id, name: apiKeys.name, prefix: apiKeys.prefix, createdAt: apiKeys.createdAt });
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'api_key.created', entity: 'api_key', entityId: row!.id });
    return { key: row, raw };
  }

  @Delete(':id')
  async revoke(@Req() req: ApiRequest, @Param('id') id: string) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    await this.handle.db.delete(apiKeys).where(and(eq(apiKeys.id, id), eq(apiKeys.storeId, req.storeId!)));
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'api_key.revoked', entity: 'api_key', entityId: id });
    return { ok: true };
  }
}
