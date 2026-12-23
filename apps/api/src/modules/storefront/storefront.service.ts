import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { hash, verify } from '@node-rs/argon2';
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  or,
  sql,
} from '@dukkan/db';
import type { SQL } from '@dukkan/db';
import {
  customerAddresses,
  customers,
  coupons,
  orderEvents,
  orderItems,
  orders,
  pages,
  paymentMethods,
  productVariants,
  products,
  shipments,
  shippingMethods,
  storeSettings,
  stores,
  storeTextOverrides,
  categories,
} from '@dukkan/db';
import { parsePage, pageMeta, validateCoupon, type OrderStatus } from '@dukkan/config';
import { nameMatchesOrder, normalizeIraqiPhone } from '@dukkan/shared';
import { DB, type DbHandle } from '../../core/db.module';
import { CacheService } from '../../core/cache.service';
import { buildCategoryTree, nestedCategoryIds } from '../../common/utils';

export interface CustomerTokens {
  access: string;
  refresh: string;
}

@Injectable()
export class StorefrontService {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private get db() {
    return this.handle.db;
  }

  async requireStore(slug: string) {
    const [row] = await this.db
      .select({ store: stores, settings: storeSettings })
      .from(stores)
      .innerJoin(storeSettings, eq(storeSettings.storeId, stores.id))
      .where(eq(stores.slug, slug))
      .limit(1);
    if (!row) throw new NotFoundException('STORE_NOT_FOUND');
    if (row.store.status !== 'active') throw new ForbiddenException('STORE_INACTIVE');
    return row;
  }

  async getStoreConfig(slug: string) {
    const { store, settings } = await this.requireStore(slug);
    void this.cache.incrVisit(store.id);

    return this.cache.wrap(store.id, 'config', 60, async () => {
      const catRows = await this.db
        .select()
        .from(categories)
        .where(eq(categories.storeId, store.id))
        .orderBy(asc(categories.sortOrder));
      const pageRows = await this.db
        .select({ slug: pages.slug, titleAr: pages.titleAr, titleEn: pages.titleEn })
        .from(pages)
        .where(and(eq(pages.storeId, store.id), eq(pages.isPublished, true)));
      const shipping = await this.db
        .select({ id: shippingMethods.id, nameAr: shippingMethods.nameAr, nameEn: shippingMethods.nameEn, fee: shippingMethods.fee })
        .from(shippingMethods)
        .where(and(eq(shippingMethods.storeId, store.id), eq(shippingMethods.isActive, true)))
        .orderBy(asc(shippingMethods.sortOrder));
      const payments = await this.db
        .select({ type: paymentMethods.type, nameAr: paymentMethods.nameAr, nameEn: paymentMethods.nameEn })
        .from(paymentMethods)
        .where(and(eq(paymentMethods.storeId, store.id), eq(paymentMethods.isActive, true)));

      const textRows = await this.db
        .select({ key: storeTextOverrides.key, locale: storeTextOverrides.locale, value: storeTextOverrides.value })
        .from(storeTextOverrides)
        .where(eq(storeTextOverrides.storeId, store.id));

      const textOverrides: Record<string, Record<string, string>> = {};
      for (const row of textRows) {
        const loc = row.locale as 'ar' | 'en';
        if (!textOverrides[loc]) textOverrides[loc] = {};
        textOverrides[loc][row.key] = row.value;
      }

      return {
        store: {
          id: store.id,
          slug: store.slug,
          name: store.name,
          currency: store.currency,
          defaultLocale: store.defaultLocale,
          logoUrl: settings.logoUrl,
          contactEmail: store.contactEmail,
          contactPhone: store.contactPhone,
          announcementAr: settings.announcementAr,
          announcementEn: settings.announcementEn,
          heroTitleAr: settings.heroTitleAr,
          heroTitleEn: settings.heroTitleEn,
          heroSubtitleAr: settings.heroSubtitleAr,
          heroSubtitleEn: settings.heroSubtitleEn,
          heroImageUrl: settings.heroImageUrl,
          theme: settings.theme,
          themeOptions: settings.themeOptions,
          primaryColor: settings.primaryColor,
          accentColor: settings.accentColor,
          radiusStyle: settings.radiusStyle,
          motionLevel: settings.motionLevel,
          fontAr: settings.fontAr,
          fontEn: settings.fontEn,
          sectionsOrder: settings.sectionsOrder,
          hiddenSections: settings.hiddenSections,
        },
        textOverrides,
        categories: buildCategoryTree(catRows),
        pages: pageRows,
        shippingMethods: shipping,
        paymentMethods: payments,
      };
    });
  }

  async listProducts(
    slug: string,
    query: { page?: string; limit?: string; q?: string; category?: string; sort?: string; featured?: string; facets?: string },
  ) {
    const { store } = await this.requireStore(slug);
    const key = `products:${JSON.stringify(query)}`;
    return this.cache.wrap(store.id, key, 30, async () => {
      const params = parsePage(query.page, query.limit, 48);
      const conditions = [eq(products.storeId, store.id), eq(products.status, 'active')];
      if (query.featured === 'true') conditions.push(eq(products.isFeatured, true));
      if (query.q?.trim()) {
        const term = `%${query.q.trim()}%`;
        conditions.push(
          or(ilike(products.nameAr, term), ilike(products.nameEn, term), ilike(products.sku, term))!,
        );
      }
      const needsTree = Boolean(query.category) || query.facets === 'true';
      const catRows = needsTree
        ? await this.db.select().from(categories).where(eq(categories.storeId, store.id))
        : [];
      const tree = needsTree ? buildCategoryTree(catRows) : [];
      const facetConditions = [...conditions];
      if (query.category) {
        const ids = nestedCategoryIds(tree, query.category);
        if (!ids) {
          const facets = query.facets === 'true' ? await this.categoryFacets(store.id, conditions, []) : undefined;
          return { items: [], meta: pageMeta(0, params), ...(facets ? { facets } : {}) };
        }
        conditions.push(inArray(products.categoryId, ids));
      }

      const where = and(...conditions);
      const sort = query.sort ?? 'newest';
      const orderBy =
        sort === 'price_asc'
          ? asc(sql`coalesce(${products.salePrice}, ${products.price})`)
          : sort === 'price_desc'
            ? desc(sql`coalesce(${products.salePrice}, ${products.price})`)
            : desc(products.createdAt);

      const [rows, totalRow, facets] = await Promise.all([
        this.db
          .select({
            id: products.id,
            slug: products.slug,
            nameAr: products.nameAr,
            nameEn: products.nameEn,
            price: products.price,
            salePrice: products.salePrice,
            images: products.images,
            stock: products.stock,
            isFeatured: products.isFeatured,
            createdAt: products.createdAt,
          })
          .from(products)
          .where(where)
          .orderBy(orderBy)
          .limit(params.limit)
          .offset(params.offset),
        this.db.select({ value: count() }).from(products).where(where),
        query.facets === 'true' ? this.categoryFacets(store.id, facetConditions, tree) : Promise.resolve(undefined),
      ]);
      return {
        items: rows,
        meta: pageMeta(Number(totalRow[0]?.value ?? 0), params),
        ...(facets ? { facets } : {}),
      };
    });
  }

  private async categoryFacets(
    storeId: string,
    conditions: SQL[],
    tree: ReturnType<typeof buildCategoryTree>,
  ) {
    const rows = await this.db
      .select({ categoryId: products.categoryId, value: count() })
      .from(products)
      .where(and(...conditions))
      .groupBy(products.categoryId);
    const rootOf = new Map<string, string>();
    const assign = (nodes: ReturnType<typeof buildCategoryTree>, rootId: string | null) => {
      for (const node of nodes) {
        const root = rootId ?? node.id;
        rootOf.set(node.id, root);
        assign(node.children, root);
      }
    };
    assign(tree, null);
    const totals = new Map<string | null, number>();
    for (const row of rows) {
      const key = row.categoryId ? rootOf.get(row.categoryId) ?? row.categoryId : null;
      totals.set(key, (totals.get(key) ?? 0) + Number(row.value));
    }
    return {
      categories: [...totals.entries()].map(([categoryId, value]) => ({ categoryId, count: value })),
    };
  }

  async getProduct(slug: string, productSlug: string) {
    const { store } = await this.requireStore(slug);
    return this.cache.wrap(store.id, `product:${productSlug}`, 30, async () => {
      const [product] = await this.db
        .select()
        .from(products)
        .where(and(eq(products.storeId, store.id), eq(products.slug, productSlug), eq(products.status, 'active')))
        .limit(1);
      if (!product) throw new NotFoundException('PRODUCT_NOT_FOUND');
      const variants = await this.db
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, product.id));
      const relatedConditions = [eq(products.storeId, store.id), eq(products.status, 'active'), sql`${products.id} <> ${product.id}`];
      if (product.categoryId) relatedConditions.push(eq(products.categoryId, product.categoryId));
      const related = await this.db
        .select({
          id: products.id,
          slug: products.slug,
          nameAr: products.nameAr,
          nameEn: products.nameEn,
          price: products.price,
          salePrice: products.salePrice,
          images: products.images,
          stock: products.stock,
          isFeatured: products.isFeatured,
        })
        .from(products)
        .where(and(...relatedConditions))
        .limit(4);
      let categorySlug: string | null = null;
      if (product.categoryId) {
        const [cat] = await this.db
          .select({ slug: categories.slug })
          .from(categories)
          .where(eq(categories.id, product.categoryId))
          .limit(1);
        categorySlug = cat?.slug ?? null;
      }
      return { product, variants, related, categorySlug, currency: store.currency };
    });
  }

  async getPage(slug: string, pageSlug: string) {
    const { store } = await this.requireStore(slug);
    const [page] = await this.db
      .select()
      .from(pages)
      .where(and(eq(pages.storeId, store.id), eq(pages.slug, pageSlug), eq(pages.isPublished, true)))
      .limit(1);
    if (!page) throw new NotFoundException('PAGE_NOT_FOUND');
    return { page };
  }

  async validateCoupon(slug: string, code: string, subtotal: number) {
    const { store } = await this.requireStore(slug);
    const [coupon] = await this.db
      .select()
      .from(coupons)
      .where(and(eq(coupons.storeId, store.id), eq(coupons.code, code.toUpperCase().trim())))
      .limit(1);
    if (!coupon) throw new BadRequestException('COUPON_INVALID');
    const check = validateCoupon(
      { ...coupon, value: Number(coupon.value), minSubtotal: Number(coupon.minSubtotal) },
      subtotal,
    );
    if (!check.ok) throw new BadRequestException(check.error);
    const discount =
      coupon.type === 'percent' ? (subtotal * Number(coupon.value)) / 100 : Number(coupon.value);
    return { code: coupon.code, type: coupon.type, value: Number(coupon.value), discount: Math.min(discount, subtotal) };
  }

  // ---------- customer accounts ----------

  private customerTokens(customerId: string, storeId: string, email: string, tokenVersion: number): CustomerTokens {
    const payload = { sub: customerId, type: 'customer' as const, storeId, email, tv: tokenVersion };
    return {
      access: this.jwt.sign(payload),
      refresh: this.jwt.sign(payload, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh',
        expiresIn: Number(this.config.get('REFRESH_TOKEN_TTL') ?? 604800),
      }),
    };
  }

  async customerRegister(slug: string, input: { email: string; password: string; name: string; phone?: string }) {
    const { store } = await this.requireStore(slug);
    const email = input.email.toLowerCase().trim();
    const [existing] = await this.db
      .select()
      .from(customers)
      .where(and(eq(customers.storeId, store.id), eq(customers.email, email)))
      .limit(1);
    if (existing) {
      if (existing.passwordHash) throw new ConflictException('EMAIL_TAKEN');
      const passwordHash = await hash(input.password);
      const [updated] = await this.db
        .update(customers)
        .set({ passwordHash, name: input.name, phone: input.phone ?? existing.phone })
        .where(eq(customers.id, existing.id))
        .returning();
      await this.attachOrders(store.id, updated!.id, email);
      return { customer: this.safeCustomer(updated!), tokens: this.customerTokens(updated!.id, store.id, email, updated!.tokenVersion) };
    }
    const [customer] = await this.db
      .insert(customers)
      .values({ storeId: store.id, email, name: input.name.trim(), phone: input.phone ?? null, passwordHash: await hash(input.password) })
      .returning();
    await this.attachOrders(store.id, customer!.id, email);
    return { customer: this.safeCustomer(customer!), tokens: this.customerTokens(customer!.id, store.id, email, customer!.tokenVersion) };
  }

  async customerLogin(slug: string, email: string, password: string) {
    const { store } = await this.requireStore(slug);
    const [customer] = await this.db
      .select()
      .from(customers)
      .where(and(eq(customers.storeId, store.id), eq(customers.email, email.toLowerCase().trim())))
      .limit(1);
    if (!customer?.passwordHash) throw new UnauthorizedException('INVALID_CREDENTIALS');
    const ok = await verify(customer.passwordHash, password).catch(() => false);
    if (!ok) throw new UnauthorizedException('INVALID_CREDENTIALS');
    await this.attachOrders(store.id, customer.id, customer.email);
    return {
      customer: this.safeCustomer(customer),
      tokens: this.customerTokens(customer.id, store.id, customer.email, customer.tokenVersion),
    };
  }

  /** FIX(A11): customer logout bumps tokenVersion so old access/refresh cookies stop working. */
  async revokeCustomer(tokens: { access?: string; refresh?: string }): Promise<void> {
    let payload: { sub?: string; storeId?: string; type?: string } | null = null;
    if (tokens.access) {
      try {
        payload = this.jwt.verify(tokens.access);
      } catch {
        payload = null;
      }
    }
    if (!payload && tokens.refresh) {
      try {
        payload = this.jwt.verify(tokens.refresh, {
          secret: this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh',
        });
      } catch {
        payload = null;
      }
    }
    if (!payload || payload.type !== 'customer' || !payload.sub || !payload.storeId) return;
    await this.db
      .update(customers)
      .set({ tokenVersion: sql`${customers.tokenVersion} + 1` })
      .where(and(eq(customers.id, payload.sub), eq(customers.storeId, payload.storeId)));
  }

  private async attachOrders(storeId: string, customerId: string, email: string) {
    await this.db
      .update(orders)
      .set({ customerId })
      .where(and(eq(orders.storeId, storeId), eq(orders.email, email), isNull(orders.customerId)));
  }

  private safeCustomer(row: typeof customers.$inferSelect) {
    return { id: row.id, email: row.email, name: row.name, phone: row.phone, createdAt: row.createdAt };
  }

  async customerMe(storeId: string, customerId: string) {
    const [customer] = await this.db
      .select()
      .from(customers)
      .where(and(eq(customers.id, customerId), eq(customers.storeId, storeId)))
      .limit(1);
    if (!customer) throw new UnauthorizedException('CUSTOMER_UNAUTHORIZED');
    return { customer: this.safeCustomer(customer) };
  }

  async customerOrders(storeId: string, customerId: string) {
    const rows = await this.db
      .select({
        id: orders.id,
        number: orders.number,
        status: orders.status,
        total: orders.total,
        currency: orders.currency,
        createdAt: orders.createdAt,
        paymentMethod: orders.paymentMethod,
        itemCount: sql<number>`(select count(*) from order_items oi where oi.order_id = ${orders.id})`,
      })
      .from(orders)
      .where(and(eq(orders.storeId, storeId), eq(orders.customerId, customerId)))
      .orderBy(desc(orders.createdAt));
    return { items: rows };
  }

  async customerAddresses(storeId: string, customerId: string) {
    const rows = await this.db
      .select()
      .from(customerAddresses)
      .where(eq(customerAddresses.customerId, customerId))
      .orderBy(desc(customerAddresses.isDefault));
    void storeId;
    return { items: rows };
  }

  async addAddress(
    storeId: string,
    customerId: string,
    input: { label?: string; city: string; street: string; phone?: string; isDefault?: boolean },
  ) {
    await this.customerMe(storeId, customerId);
    if (input.isDefault) {
      await this.db
        .update(customerAddresses)
        .set({ isDefault: false })
        .where(eq(customerAddresses.customerId, customerId));
    }
    const [row] = await this.db
      .insert(customerAddresses)
      .values({
        customerId,
        label: input.label ?? 'Home',
        city: input.city,
        street: input.street,
        phone: input.phone ?? null,
        isDefault: input.isDefault ?? false,
      })
      .returning();
    return { address: row };
  }

  async deleteAddress(storeId: string, customerId: string, addressId: string) {
    await this.customerMe(storeId, customerId);
    await this.db
      .delete(customerAddresses)
      .where(and(eq(customerAddresses.id, addressId), eq(customerAddresses.customerId, customerId)));
    return { ok: true };
  }

  async updateProfile(storeId: string, customerId: string, input: { name?: string; phone?: string; password?: string }) {
    await this.customerMe(storeId, customerId);
    const patch: Record<string, unknown> = {};
    if (input.name) patch.name = input.name.trim();
    if (input.phone) patch.phone = input.phone;
    if (input.password) {
      patch.passwordHash = await hash(input.password);
      patch.tokenVersion = sql`${customers.tokenVersion} + 1`;
    }
    await this.db.update(customers).set(patch).where(eq(customers.id, customerId));
    return this.customerMe(storeId, customerId);
  }

  async lookupOrder(slug: string, number: number, email: string) {
    const { store } = await this.requireStore(slug);
    const [order] = await this.db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.storeId, store.id),
          eq(orders.number, number),
          eq(orders.email, email.toLowerCase().trim()),
        ),
      )
      .limit(1);
    if (!order) throw new NotFoundException('ORDER_NOT_FOUND');
    const snapshot = await this.loadOrderSnapshot(order);
    return { ...snapshot, currency: store.currency ?? order.currency, storeName: store.name };
  }

  private static readonly PHONE_LOOKUP_WINDOW_MS = 60 * 60_000;
  private static readonly PHONE_LOOKUP_LIMIT = 10;
  private static readonly LOOKUP_WINDOW_DAYS = 180;
  private static readonly LOOKUP_MAX_RESULTS = 5;
  private readonly lookupAttempts = new Map<string, number[]>();

  private lookupNotFound(): NotFoundException {
    return new NotFoundException({ statusCode: 404, message: 'NOT_FOUND', error: 'Not Found' });
  }

  /** Per store + normalized phone cap, independent of IP, to slow down name guessing. */
  private enforcePhoneLookupLimit(storeId: string, phone: string): void {
    const now = Date.now();
    const windowStart = now - StorefrontService.PHONE_LOOKUP_WINDOW_MS;
    const key = `${storeId}:${phone}`;
    const recent = (this.lookupAttempts.get(key) ?? []).filter((time) => time > windowStart);
    if (recent.length >= StorefrontService.PHONE_LOOKUP_LIMIT) {
      this.lookupAttempts.set(key, recent);
      throw new HttpException({ statusCode: 429, message: 'RATE_LIMITED', error: 'Too Many Requests' }, HttpStatus.TOO_MANY_REQUESTS);
    }
    recent.push(now);
    this.lookupAttempts.set(key, recent);
    // Keep the in-memory map bounded: drop keys with no attempt inside the window.
    if (this.lookupAttempts.size > 5000) {
      for (const [entryKey, times] of this.lookupAttempts) {
        if (!times.some((time) => time > windowStart)) this.lookupAttempts.delete(entryKey);
      }
    }
  }

  /**
   * FIX(A12): public lookup by customer name + phone.
   * Matching requires BOTH the normalized phone and the normalized name words.
   * All failures (unknown phone, wrong name, no orders) throw the same 404 body.
   * Returned data is deliberately minimal: no address, phone, email or internal notes.
   */
  async lookupOrdersByNamePhone(slug: string, input: { name: string; phone: string }) {
    const { store } = await this.requireStore(slug);
    const phone = normalizeIraqiPhone(input.phone);
    if (!phone) throw this.lookupNotFound();
    this.enforcePhoneLookupLimit(store.id, phone);

    const since = new Date(Date.now() - StorefrontService.LOOKUP_WINDOW_DAYS * 24 * 60 * 60_000);
    // Normalize existing phones in JS (orders may store 07.. or +964..), then keep the latest 5.
    const candidates = await this.db
      .select({
        id: orders.id,
        number: orders.number,
        trackingCode: orders.trackingCode,
        status: orders.status,
        total: orders.total,
        currency: orders.currency,
        paymentMethod: orders.paymentMethod,
        createdAt: orders.createdAt,
        phone: orders.phone,
        shippingName: orders.shippingName,
      })
      .from(orders)
      .where(and(eq(orders.storeId, store.id), gte(orders.createdAt, since)))
      .orderBy(desc(orders.createdAt));
    const matched = candidates
      .filter((order) => normalizeIraqiPhone(order.phone) === phone && nameMatchesOrder(order.shippingName, input.name))
      .slice(0, StorefrontService.LOOKUP_MAX_RESULTS);
    if (matched.length === 0) throw this.lookupNotFound();

    const orderIds = matched.map((order) => order.id);
    const [itemRows, eventRows] = await Promise.all([
      this.db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)),
      this.db
        .select()
        .from(orderEvents)
        .where(inArray(orderEvents.orderId, orderIds))
        .orderBy(asc(orderEvents.createdAt)),
    ]);
    const variantIds = [...new Set(itemRows.map((item) => item.variantId).filter((id): id is string => Boolean(id)))];
    const variantRows = variantIds.length
      ? await this.db
          .select({ id: productVariants.id, nameAr: productVariants.nameAr, nameEn: productVariants.nameEn })
          .from(productVariants)
          .where(inArray(productVariants.id, variantIds))
      : [];
    const variantById = new Map(variantRows.map((variant) => [variant.id, variant]));

    return {
      orders: matched.map((order) => ({
        number: order.number,
        trackingCode: order.trackingCode,
        status: order.status,
        total: order.total,
        currency: order.currency,
        paymentMethod: order.paymentMethod,
        createdAt: order.createdAt,
        items: itemRows
          .filter((item) => item.orderId === order.id)
          .map((item) => {
            const variant = item.variantId ? variantById.get(item.variantId) : undefined;
            return {
              nameAr: item.nameAr,
              nameEn: item.nameEn,
              qty: item.qty,
              variant: variant ? { nameAr: variant.nameAr, nameEn: variant.nameEn } : null,
            };
          }),
        timeline: eventRows
          .filter((event) => event.orderId === order.id)
          .map((event) => ({ type: event.type, createdAt: event.createdAt })),
      })),
    };
  }

  async lookupOrderByTrackingCode(slug: string, trackingCode: string) {
    const { store } = await this.requireStore(slug);
    const code = trackingCode.trim().toUpperCase();
    if (!code) throw new NotFoundException('ORDER_NOT_FOUND');
    const [order] = await this.db
      .select()
      .from(orders)
      .where(and(eq(orders.storeId, store.id), eq(orders.trackingCode, code)))
      .limit(1);
    if (!order) throw new NotFoundException('ORDER_NOT_FOUND');
    const snapshot = await this.loadOrderSnapshot(order);
    return { ...snapshot, currency: store.currency ?? order.currency, storeName: store.name };
  }

  private async loadOrderSnapshot(order: typeof orders.$inferSelect) {
    const [items, events, orderShipments] = await Promise.all([
      this.db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
      this.db.select().from(orderEvents).where(eq(orderEvents.orderId, order.id)).orderBy(asc(orderEvents.createdAt)),
      this.db.select().from(shipments).where(eq(shipments.orderId, order.id)).orderBy(desc(shipments.createdAt)),
    ]);
    return { order, items, events, shipments: orderShipments };
  }

  async orderStatuses(storeId: string): Promise<Record<OrderStatus, number>> {
    const rows = await this.db
      .select({ status: orders.status, value: count() })
      .from(orders)
      .where(eq(orders.storeId, storeId))
      .groupBy(orders.status);
    return rows.reduce(
      (acc, r) => ({ ...acc, [r.status]: Number(r.value) }),
      {} as Record<OrderStatus, number>,
    );
  }
}
