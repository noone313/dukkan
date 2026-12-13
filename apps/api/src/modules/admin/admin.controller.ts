import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { auditLog, orders, storeMembers, stores, users } from '@dukkan/db';
import { PLANS, parsePage, pageMeta } from '@dukkan/config';
import { DB, type DbHandle } from '../../core/db.module';
import { CacheService } from '../../core/cache.service';
import { AuditService } from '../../core/audit.service';
import { JwtAuthGuard, StoreAccessGuard, SuperAdminGuard } from '../../common/guards';
import type { ApiRequest } from '../../common/types';
import { ZodPipe } from '../../common/zod.pipe';
import { num } from '../../common/utils';

const updateStoreSchema = z.object({
  status: z.enum(['pending', 'active', 'suspended']).optional(),
  plan: z.enum(['free', 'pro']).optional(),
});

@ApiTags('admin')
@UseGuards(JwtAuthGuard, StoreAccessGuard, SuperAdminGuard)
@Controller('admin')
export class AdminController {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
  ) {}

  @Get('overview')
  async overview() {
    const [[totalStores], [activeStores], [merchantRow], [orderRow], [revenueRow], recent] = await Promise.all([
      this.handle.db.select({ value: count() }).from(stores),
      this.handle.db.select({ value: count() }).from(stores).where(eq(stores.status, 'active')),
      this.handle.db
        .select({ value: sql<number>`count(distinct ${storeMembers.userId})` })
        .from(storeMembers),
      this.handle.db.select({ value: count() }).from(orders),
      this.handle.db
        .select({ value: sql<string>`coalesce(sum(${orders.total}),0)` })
        .from(orders)
        .where(and(eq(orders.currency, 'IQD'), sql`${orders.status} in ('paid','processing','shipped','delivered')`)),
      this.handle.db
        .select({
          id: stores.id,
          name: stores.name,
          slug: stores.slug,
          status: stores.status,
          plan: stores.plan,
          createdAt: stores.createdAt,
          ownerEmail: users.email,
        })
        .from(stores)
        .leftJoin(
          storeMembers,
          and(eq(storeMembers.storeId, stores.id), eq(storeMembers.role, 'merchant_owner')),
        )
        .leftJoin(users, eq(users.id, storeMembers.userId))
        .orderBy(desc(stores.createdAt))
        .limit(6),
    ]);
    return {
      totalStores: Number(totalStores?.value ?? 0),
      activeStores: Number(activeStores?.value ?? 0),
      merchants: Number(merchantRow?.value ?? 0),
      totalOrders: Number(orderRow?.value ?? 0),
      revenueIqd: num(revenueRow?.value),
      recentStores: recent,
    };
  }

  @Get('stores')
  async listStores(@Query() query: Record<string, string>) {
    const params = parsePage(query.page, query.limit, 100);
    const conditions: ReturnType<typeof eq>[] = [];
    if (query.status && ['pending', 'active', 'suspended'].includes(query.status)) {
      conditions.push(eq(stores.status, query.status as 'pending' | 'active' | 'suspended'));
    }
    if (query.plan && ['free', 'pro'].includes(query.plan)) {
      conditions.push(eq(stores.plan, query.plan as 'free' | 'pro'));
    }
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      conditions.push(or(ilike(stores.name, term), ilike(stores.slug, term))!);
    }
    const where = conditions.length ? and(...conditions) : undefined;

    const [rows, totalRow] = await Promise.all([
      this.handle.db
        .select({
          id: stores.id,
          name: stores.name,
          slug: stores.slug,
          status: stores.status,
          plan: stores.plan,
          currency: stores.currency,
          createdAt: stores.createdAt,
          ownerEmail: users.email,
          ownerName: users.name,
          productsCount: sql<number>`(select count(*) from products p where p.store_id = ${stores.id})`,
          ordersCount: sql<number>`(select count(*) from orders o where o.store_id = ${stores.id})`,
        })
        .from(stores)
        .leftJoin(
          storeMembers,
          and(eq(storeMembers.storeId, stores.id), eq(storeMembers.role, 'merchant_owner')),
        )
        .leftJoin(users, eq(users.id, storeMembers.userId))
        .where(where)
        .orderBy(desc(stores.createdAt))
        .limit(params.limit)
        .offset(params.offset),
      this.handle.db.select({ value: count() }).from(stores).where(where),
    ]);
    return { items: rows, meta: pageMeta(Number(totalRow[0]?.value ?? 0), params) };
  }

  @Patch('stores/:id')
  async updateStore(
    @Req() req: ApiRequest,
    @Param('id') id: string,
    @Body(new ZodPipe(updateStoreSchema)) body: z.infer<typeof updateStoreSchema>,
  ) {
    const [store] = await this.handle.db.select().from(stores).where(eq(stores.id, id)).limit(1);
    if (!store) throw new NotFoundException('STORE_NOT_FOUND');
    if (!body.status && !body.plan) throw new BadRequestException('NOTHING_TO_UPDATE');
    const [updated] = await this.handle.db
      .update(stores)
      .set({
        ...(body.status ? { status: body.status } : {}),
        ...(body.plan ? { plan: body.plan } : {}),
        updatedAt: new Date(),
      })
      .where(eq(stores.id, id))
      .returning();
    await this.cache.invalidate(id);
    const action =
      body.status === 'active'
        ? 'store.approved'
        : body.status === 'suspended'
          ? 'store.suspended'
          : body.plan
            ? 'store.plan_changed'
            : 'store.updated';
    void this.audit.log({
      storeId: id,
      actorId: req.user!.sub,
      actorEmail: req.user!.email,
      action,
      entity: 'store',
      entityId: id,
      meta: { status: body.status, plan: body.plan },
    });
    return { store: updated };
  }

  @Get('plans')
  async plans() {
    const rows = await this.handle.db
      .select({ plan: stores.plan, value: count() })
      .from(stores)
      .groupBy(stores.plan);
    const counts: Record<string, number> = {};
    for (const row of rows) counts[row.plan] = Number(row.value);
    return {
      plans: Object.entries(PLANS).map(([id, def]) => ({
        id,
        label: def.label,
        maxProducts: def.maxProducts,
        maxStaff: def.maxStaff,
        stores: counts[id] ?? 0,
      })),
    };
  }

  @Get('audit')
  async auditList(@Query() query: Record<string, string>) {
    const params = parsePage(query.page, query.limit, 100);
    const [items, [totalRow]] = await Promise.all([
      this.handle.db
        .select()
        .from(auditLog)
        .orderBy(desc(auditLog.createdAt))
        .limit(params.limit)
        .offset(params.offset),
      this.handle.db.select({ value: count() }).from(auditLog),
    ]);
    return { items, meta: pageMeta(Number(totalRow?.value ?? 0), params) };
  }
}
