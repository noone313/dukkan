import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { and, desc, eq } from '@dukkan/db';
import { z } from 'zod';
import { coupons } from '@dukkan/db';
import { DB, type DbHandle } from '../../../core/db.module';
import { CacheService } from '../../../core/cache.service';
import { AuditService } from '../../../core/audit.service';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';
import { ZodPipe } from '../../../common/zod.pipe';
import { isOwner, money } from '../../../common/utils';

const couponSchema = z.object({
  code: z.string().min(2).max(40).regex(/^[A-Za-z0-9_-]+$/),
  type: z.enum(['percent', 'fixed']),
  value: z.number().min(0.01).max(10_000_000),
  minSubtotal: z.number().min(0).max(10_000_000).default(0),
  maxUses: z.number().int().min(1).max(1_000_000).nullable().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().default(true),
});

@ApiTags('merchant-coupons')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/coupons')
export class CouponsController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async list(@Req() req: ApiRequest) {
    const items = await this.handle.db
      .select()
      .from(coupons)
      .where(eq(coupons.storeId, req.storeId!))
      .orderBy(desc(coupons.createdAt));
    return { items };
  }

  @Post()
  async create(@Req() req: ApiRequest, @Body(new ZodPipe(couponSchema)) body: z.infer<typeof couponSchema>) {
    const code = body.code.toUpperCase().trim();
    const [existing] = await this.handle.db
      .select({ id: coupons.id })
      .from(coupons)
      .where(and(eq(coupons.storeId, req.storeId!), eq(coupons.code, code)))
      .limit(1);
    if (existing) throw new BadRequestException('COUPON_EXISTS');
    const [row] = await this.handle.db
      .insert(coupons)
      .values({
        storeId: req.storeId!,
        code,
        type: body.type,
        value: money(body.value),
        minSubtotal: money(body.minSubtotal),
        maxUses: body.maxUses ?? null,
        startsAt: body.startsAt ? new Date(body.startsAt) : null,
        endsAt: body.endsAt ? new Date(body.endsAt) : null,
        isActive: body.isActive,
      })
      .returning();
    await this.cache.invalidate(req.storeId!);
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'coupon.created', entity: 'coupon', entityId: row!.id });
    return { coupon: row };
  }

  @Patch(':id')
  async update(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(couponSchema)) body: z.infer<typeof couponSchema>,
  ) {
    const [row] = await this.handle.db
      .update(coupons)
      .set({
        code: body.code.toUpperCase().trim(),
        type: body.type,
        value: money(body.value),
        minSubtotal: money(body.minSubtotal),
        maxUses: body.maxUses ?? null,
        startsAt: body.startsAt ? new Date(body.startsAt) : null,
        endsAt: body.endsAt ? new Date(body.endsAt) : null,
        isActive: body.isActive,
      })
      .where(and(eq(coupons.id, id), eq(coupons.storeId, req.storeId!)))
      .returning();
    if (!row) throw new BadRequestException('COUPON_NOT_FOUND');
    await this.cache.invalidate(req.storeId!);
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'coupon.updated', entity: 'coupon', entityId: id });
    return { coupon: row };
  }

  @Delete(':id')
  async remove(@Req() req: ApiRequest, @Param('id') id: string) {
    if (!isOwner(req.memberRole)) throw new ForbiddenException('OWNER_ONLY');
    await this.handle.db.delete(coupons).where(and(eq(coupons.id, id), eq(coupons.storeId, req.storeId!)));
    await this.cache.invalidate(req.storeId!);
    void this.audit.log({ storeId: req.storeId!, actorEmail: req.user!.email, action: 'coupon.deleted', entity: 'coupon', entityId: id });
    return { ok: true };
  }
}
