import { Controller, Get, Inject, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { customers, orders } from '@dukkan/db';
import { parsePage, pageMeta } from '@dukkan/config';
import { DB, type DbHandle } from '../../../core/db.module';
import { JwtAuthGuard, StoreAccessGuard } from '../../../common/guards';
import type { ApiRequest } from '../../../common/types';

@ApiTags('merchant-customers')
@UseGuards(JwtAuthGuard, StoreAccessGuard)
@Controller('merchant/customers')
export class CustomersController {
  constructor(@Inject(DB) private readonly handle: DbHandle) {}

  @Get()
  async list(@Req() req: ApiRequest, @Query() query: Record<string, string>) {
    const params = parsePage(query.page, query.limit, 100);
    const conditions = [eq(customers.storeId, req.storeId!)];
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      conditions.push(or(ilike(customers.name, term), ilike(customers.email, term), ilike(customers.phone, term))!);
    }
    const where = and(...conditions);
    const [rows, totalRow] = await Promise.all([
      this.handle.db
        .select({
          id: customers.id,
          email: customers.email,
          name: customers.name,
          phone: customers.phone,
          hasAccount: sql<boolean>`(${customers.passwordHash} is not null)`,
          createdAt: customers.createdAt,
          ordersCount: sql<number>`(select count(*) from orders o where o.customer_id = ${customers.id})`,
          totalSpent: sql<string>`(select coalesce(sum(o.total),0) from orders o where o.customer_id = ${customers.id} and o.status in ('paid','processing','shipped','delivered'))`,
        })
        .from(customers)
        .where(where)
        .orderBy(desc(customers.createdAt))
        .limit(params.limit)
        .offset(params.offset),
      this.handle.db.select({ value: count() }).from(customers).where(where),
    ]);
    void orders;
    return { items: rows, meta: pageMeta(Number(totalRow[0]?.value ?? 0), params) };
  }
}
