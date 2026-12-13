import { Controller, Get, Inject, NotFoundException, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { orders, products } from '@dukkan/db';
import { parsePage, pageMeta } from '@dukkan/config';
import { DB, type DbHandle } from '../../core/db.module';
import { ApiKeyGuard } from '../../common/guards';
import type { ApiRequest } from '../../common/types';

@ApiTags('public-api')
@UseGuards(ApiKeyGuard)
@Controller('v1')
export class PublicApiController {
  constructor(@Inject(DB) private readonly handle: DbHandle) {}

  @Get('products')
  async listProducts(@Req() req: ApiRequest, @Query() query: Record<string, string>) {
    const params = parsePage(query.page, query.limit, 100);
    const conditions = [eq(products.storeId, req.apiStoreId!), eq(products.status, 'active')];
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      conditions.push(or(ilike(products.nameAr, term), ilike(products.nameEn, term))!);
    }
    const where = and(...conditions);
    const [items, [totalRow]] = await Promise.all([
      this.handle.db
        .select({
          id: products.id,
          slug: products.slug,
          nameAr: products.nameAr,
          nameEn: products.nameEn,
          sku: products.sku,
          price: products.price,
          salePrice: products.salePrice,
          stock: products.stock,
          images: products.images,
        })
        .from(products)
        .where(where)
        .orderBy(desc(products.createdAt))
        .limit(params.limit)
        .offset(params.offset),
      this.handle.db.select({ value: count() }).from(products).where(where),
    ]);
    return { items, meta: pageMeta(Number(totalRow?.value ?? 0), params) };
  }

  @Get('products/:slug')
  async product(@Req() req: ApiRequest, @Param('slug') slug: string) {
    const [row] = await this.handle.db
      .select()
      .from(products)
      .where(and(eq(products.storeId, req.apiStoreId!), eq(products.slug, slug), eq(products.status, 'active')))
      .limit(1);
    if (!row) throw new NotFoundException('PRODUCT_NOT_FOUND');
    return { product: row };
  }

  @Get('orders')
  async listOrders(@Req() req: ApiRequest, @Query() query: Record<string, string>) {
    const params = parsePage(query.page, query.limit, 100);
    const where = eq(orders.storeId, req.apiStoreId!);
    const [items, [totalRow]] = await Promise.all([
      this.handle.db
        .select({
          id: orders.id,
          number: orders.number,
          email: orders.email,
          status: orders.status,
          paymentMethod: orders.paymentMethod,
          paymentStatus: orders.paymentStatus,
          total: orders.total,
          currency: orders.currency,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .where(where)
        .orderBy(desc(orders.createdAt))
        .limit(params.limit)
        .offset(params.offset),
      this.handle.db.select({ value: count() }).from(orders).where(where),
    ]);
    return { items, meta: pageMeta(Number(totalRow?.value ?? 0), params) };
  }
}
