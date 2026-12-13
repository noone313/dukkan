import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, gte, ilike, inArray, or, sql } from 'drizzle-orm';
import { customers, orderItems, orders, products } from '@dukkan/db';
import { DB, type DbHandle } from '../../../core/db.module';
import { CacheService } from '../../../core/cache.service';
import { num } from '../../../common/utils';

const REVENUE_STATUSES = ['paid', 'processing', 'shipped', 'delivered'] as const;

@Injectable()
export class DashboardService {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
  ) {}

  private get db() {
    return this.handle.db;
  }

  async overview(storeId: string, daysParam?: string) {
    const days = [7, 30, 90].includes(Number(daysParam)) ? Number(daysParam) : 30;
    const from = new Date();
    from.setDate(from.getDate() - (days - 1));
    from.setHours(0, 0, 0, 0);

    const revenueWhere = and(
      eq(orders.storeId, storeId),
      gte(orders.createdAt, from),
      inArray(orders.status, [...REVENUE_STATUSES]),
    );

    const [[revenueRow], [ordersRow], [customersRow], series, topProducts, recentOrders, lowStock] =
      await Promise.all([
        this.db
          .select({ value: sql<string>`coalesce(sum(${orders.total}),0)` })
          .from(orders)
          .where(revenueWhere),
        this.db
          .select({ value: count() })
          .from(orders)
          .where(and(eq(orders.storeId, storeId), gte(orders.createdAt, from))),
        this.db
          .select({ value: count() })
          .from(customers)
          .where(and(eq(customers.storeId, storeId), gte(customers.createdAt, from))),
        this.db
          .select({
            day: sql<string>`to_char(date_trunc('day', ${orders.createdAt}), 'YYYY-MM-DD')`,
            revenue: sql<string>`coalesce(sum(${orders.total}),0)`,
            orders: count(),
          })
          .from(orders)
          .where(revenueWhere)
          .groupBy(sql`1`)
          .orderBy(sql`1`),
        this.db
          .select({
            productId: orderItems.productId,
            nameAr: orderItems.nameAr,
            nameEn: orderItems.nameEn,
            qty: sql<number>`sum(${orderItems.qty})`,
            revenue: sql<string>`sum(${orderItems.total})`,
          })
          .from(orderItems)
          .innerJoin(orders, eq(orders.id, orderItems.orderId))
          .where(revenueWhere)
          .groupBy(orderItems.productId, orderItems.nameAr, orderItems.nameEn)
          .orderBy(desc(sql`sum(${orderItems.qty})`))
          .limit(5),
        this.db
          .select({
            id: orders.id,
            number: orders.number,
            email: orders.email,
            shippingName: orders.shippingName,
            status: orders.status,
            total: orders.total,
            currency: orders.currency,
            createdAt: orders.createdAt,
          })
          .from(orders)
          .where(eq(orders.storeId, storeId))
          .orderBy(desc(orders.createdAt))
          .limit(6),
        this.db
          .select({
            id: products.id,
            nameAr: products.nameAr,
            nameEn: products.nameEn,
            stock: products.stock,
            images: products.images,
          })
          .from(products)
          .where(and(eq(products.storeId, storeId), eq(products.status, 'active'), sql`${products.stock} <= 5`))
          .orderBy(asc(products.stock))
          .limit(5),
      ]);

    const ordersCount = Number(ordersRow?.value ?? 0);
    const visits = await this.cache.visitsInRange(storeId, days);
    const conversion = visits > 0 ? Math.round((ordersCount / visits) * 1000) / 10 : 0;

    const seriesMap = new Map(series.map((s) => [s.day, { revenue: num(s.revenue), orders: Number(s.orders) }]));
    const chart: { date: string; revenue: number; orders: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      chart.push({ date: key, ...(seriesMap.get(key) ?? { revenue: 0, orders: 0 }) });
    }

    return {
      days,
      revenue: num(revenueRow?.value),
      orders: ordersCount,
      customers: Number(customersRow?.value ?? 0),
      conversion,
      visits,
      chart,
      topProducts: topProducts.map((t) => ({ ...t, qty: Number(t.qty), revenue: num(t.revenue) })),
      recentOrders,
      lowStock,
    };
  }

  async search(storeId: string, q: string) {
    const term = `%${q.trim()}%`;
    if (!q.trim()) return { products: [], orders: [], customers: [] };
    const numeric = parseInt(q.trim(), 10);
    const orderParts = [ilike(orders.email, term), ilike(orders.shippingName, term)];
    if (Number.isFinite(numeric)) orderParts.push(sql`${orders.number} = ${numeric}`);
    const [productRows, orderRows, customerRows] = await Promise.all([
      this.db
        .select({ id: products.id, nameAr: products.nameAr, nameEn: products.nameEn })
        .from(products)
        .where(and(eq(products.storeId, storeId), or(ilike(products.nameAr, term), ilike(products.nameEn, term), ilike(products.sku, term))))
        .limit(5),
      this.db
        .select({ id: orders.id, number: orders.number, email: orders.email, status: orders.status })
        .from(orders)
        .where(and(eq(orders.storeId, storeId), or(...orderParts)))
        .limit(5),
      this.db
        .select({ id: customers.id, name: customers.name, email: customers.email })
        .from(customers)
        .where(and(eq(customers.storeId, storeId), or(ilike(customers.name, term), ilike(customers.email, term))))
        .limit(5),
    ]);
    return { products: productRows, orders: orderRows, customers: customerRows };
  }

  async assertStore(storeId: string) {
    const [row] = await this.db.select({ id: orders.storeId }).from(orders).where(eq(orders.storeId, storeId)).limit(1);
    void row;
    return true;
  }

  async throwIfMissing(storeId: string) {
    if (!storeId) throw new BadRequestException('STORE_REQUIRED');
  }
}
