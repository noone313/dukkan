import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, inArray, isNotNull, or, sql } from 'drizzle-orm';
import {
  categories,
  productVariants,
  products,
  stores,
} from '@dukkan/db';
import { makeSlug, parseCsv, parsePage, pageMeta, toCsv, PLANS } from '@dukkan/config';
import { DB, type DbHandle } from '../../../core/db.module';
import { CacheService } from '../../../core/cache.service';
import { AuditService } from '../../../core/audit.service';
import { money, num } from '../../../common/utils';

export interface VariantInput {
  id?: string;
  nameAr: string;
  nameEn: string;
  sku?: string;
  price?: number | null;
  stock: number;
}

export interface ProductInput {
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  sku?: string;
  price: number;
  salePrice?: number | null;
  stock: number;
  status: 'draft' | 'active' | 'archived';
  isFeatured?: boolean;
  categoryId?: string | null;
  images?: string[];
  seoTitleAr?: string;
  seoTitleEn?: string;
  seoDescriptionAr?: string;
  seoDescriptionEn?: string;
  variants?: VariantInput[];
}

@Injectable()
export class ProductsService {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
  ) {}

  private get db() {
    return this.handle.db;
  }

  private async planLimit(storeId: string) {
    const [store] = await this.db.select({ plan: stores.plan }).from(stores).where(eq(stores.id, storeId)).limit(1);
    if (!store) throw new NotFoundException('STORE_NOT_FOUND');
    return PLANS[store.plan];
  }

  async assertCanAdd(storeId: string) {
    const plan = await this.planLimit(storeId);
    if (plan.maxProducts === null) return;
    const [row] = await this.db.select({ value: count() }).from(products).where(eq(products.storeId, storeId));
    if (Number(row?.value ?? 0) >= plan.maxProducts) throw new ForbiddenException('PLAN_LIMIT_PRODUCTS');
  }

  private async uniqueSlug(storeId: string, base: string, excludeId?: string) {
    let slug = makeSlug(base, 'product');
    let attempt = 1;
    for (;;) {
      const [existing] = await this.db
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.storeId, storeId), eq(products.slug, slug)))
        .limit(1);
      if (!existing || existing.id === excludeId) return slug;
      attempt += 1;
      slug = `${makeSlug(base, 'product')}-${attempt}`;
    }
  }

  async list(
    storeId: string,
    query: { page?: string; limit?: string; q?: string; status?: string; categoryId?: string; sort?: string },
  ) {
    const params = parsePage(query.page, query.limit, 100);
    const conditions = [eq(products.storeId, storeId)];
    if (query.status && ['draft', 'active', 'archived'].includes(query.status)) {
      conditions.push(eq(products.status, query.status as 'draft' | 'active' | 'archived'));
    }
    if (query.categoryId) conditions.push(eq(products.categoryId, query.categoryId));
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      conditions.push(or(ilike(products.nameAr, term), ilike(products.nameEn, term), ilike(products.sku, term))!);
    }
    const where = and(...conditions);
    const sort = query.sort ?? 'newest';
    const orderBy =
      sort === 'oldest'
        ? asc(products.createdAt)
        : sort === 'name'
          ? asc(products.nameEn)
          : sort === 'price_asc'
            ? asc(products.price)
            : sort === 'price_desc'
              ? desc(products.price)
              : sort === 'stock'
                ? asc(products.stock)
                : desc(products.createdAt);

    const [rows, totalRow] = await Promise.all([
      this.db
        .select({
          id: products.id,
          slug: products.slug,
          nameAr: products.nameAr,
          nameEn: products.nameEn,
          sku: products.sku,
          price: products.price,
          salePrice: products.salePrice,
          stock: products.stock,
          status: products.status,
          isFeatured: products.isFeatured,
          images: products.images,
          createdAt: products.createdAt,
          categoryId: products.categoryId,
          categoryNameAr: categories.nameAr,
          categoryNameEn: categories.nameEn,
        })
        .from(products)
        .leftJoin(categories, eq(categories.id, products.categoryId))
        .where(where)
        .orderBy(orderBy)
        .limit(params.limit)
        .offset(params.offset),
      this.db.select({ value: count() }).from(products).where(where),
    ]);
    return { items: rows, meta: pageMeta(Number(totalRow[0]?.value ?? 0), params) };
  }

  async get(storeId: string, id: string) {
    const [product] = await this.db
      .select()
      .from(products)
      .where(and(eq(products.id, id), eq(products.storeId, storeId)))
      .limit(1);
    if (!product) throw new NotFoundException('PRODUCT_NOT_FOUND');
    const variants = await this.db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, id));
    return { product, variants };
  }

  async create(storeId: string, actorEmail: string, input: ProductInput) {
    await this.assertCanAdd(storeId);
    const slug = await this.uniqueSlug(storeId, input.nameEn || input.nameAr);
    const { variants, ...rest } = input;
    const [product] = await this.db
      .insert(products)
      .values({
        storeId,
        slug,
        nameAr: input.nameAr.trim(),
        nameEn: input.nameEn.trim(),
        descriptionAr: input.descriptionAr ?? '',
        descriptionEn: input.descriptionEn ?? '',
        sku: input.sku ?? '',
        price: money(input.price),
        salePrice: input.salePrice ? money(input.salePrice) : null,
        stock: input.stock,
        status: input.status,
        isFeatured: input.isFeatured ?? false,
        categoryId: input.categoryId ?? null,
        images: input.images ?? [],
        seoTitleAr: rest.seoTitleAr ?? null,
        seoTitleEn: rest.seoTitleEn ?? null,
        seoDescriptionAr: rest.seoDescriptionAr ?? null,
        seoDescriptionEn: rest.seoDescriptionEn ?? null,
      })
      .returning();
    if (variants?.length) {
      await this.db.insert(productVariants).values(
        variants.map((v) => ({
          productId: product!.id,
          nameAr: v.nameAr,
          nameEn: v.nameEn,
          sku: v.sku ?? '',
          price: v.price !== null && v.price !== undefined ? money(v.price) : null,
          stock: v.stock,
        })),
      );
    }
    await this.cache.invalidate(storeId);
    void this.audit.log({ storeId, actorEmail, action: 'product.created', entity: 'product', entityId: product!.id, meta: { name: product!.nameEn } });
    return this.get(storeId, product!.id);
  }

  async update(storeId: string, actorEmail: string, id: string, input: ProductInput) {
    await this.get(storeId, id);
    const slug =
      input.nameEn || input.nameAr ? await this.uniqueSlug(storeId, input.nameEn || input.nameAr, id) : undefined;
    const { variants, ...rest } = input;
    await this.db
      .update(products)
      .set({
        ...(slug && slug !== undefined ? { slug } : {}),
        nameAr: input.nameAr.trim(),
        nameEn: input.nameEn.trim(),
        descriptionAr: input.descriptionAr ?? '',
        descriptionEn: input.descriptionEn ?? '',
        sku: input.sku ?? '',
        price: money(input.price),
        salePrice: input.salePrice ? money(input.salePrice) : null,
        stock: input.stock,
        status: input.status,
        isFeatured: input.isFeatured ?? false,
        categoryId: input.categoryId ?? null,
        images: input.images ?? [],
        seoTitleAr: rest.seoTitleAr ?? null,
        seoTitleEn: rest.seoTitleEn ?? null,
        seoDescriptionAr: rest.seoDescriptionAr ?? null,
        seoDescriptionEn: rest.seoDescriptionEn ?? null,
        updatedAt: new Date(),
      })
      .where(and(eq(products.id, id), eq(products.storeId, storeId)));
    await this.db.delete(productVariants).where(eq(productVariants.productId, id));
    if (variants?.length) {
      await this.db.insert(productVariants).values(
        variants.map((v) => ({
          productId: id,
          nameAr: v.nameAr,
          nameEn: v.nameEn,
          sku: v.sku ?? '',
          price: v.price !== null && v.price !== undefined ? money(v.price) : null,
          stock: v.stock,
        })),
      );
    }
    await this.cache.invalidate(storeId);
    void this.audit.log({ storeId, actorEmail, action: 'product.updated', entity: 'product', entityId: id });
    return this.get(storeId, id);
  }

  async remove(storeId: string, actorEmail: string, id: string) {
    await this.get(storeId, id);
    await this.db.delete(products).where(and(eq(products.id, id), eq(products.storeId, storeId)));
    await this.cache.invalidate(storeId);
    void this.audit.log({ storeId, actorEmail, action: 'product.deleted', entity: 'product', entityId: id });
    return { ok: true };
  }

  async bulk(
    storeId: string,
    actorEmail: string,
    action: 'delete' | 'active' | 'archived' | 'draft',
    ids: string[],
  ) {
    if (!ids.length) throw new BadRequestException('NO_IDS');
    const where = and(eq(products.storeId, storeId), inArray(products.id, ids));
    if (action === 'delete') {
      await this.db.delete(products).where(where);
    } else {
      await this.db.update(products).set({ status: action, updatedAt: new Date() }).where(where);
    }
    await this.cache.invalidate(storeId);
    void this.audit.log({ storeId, actorEmail, action: `product.bulk_${action}`, entity: 'product', meta: { count: ids.length } });
    return { ok: true, count: ids.length };
  }

  async exportCsv(storeId: string) {
    const rows = await this.db
      .select({
        nameAr: products.nameAr,
        nameEn: products.nameEn,
        sku: products.sku,
        price: products.price,
        salePrice: products.salePrice,
        stock: products.stock,
        status: products.status,
        categorySlug: categories.slug,
        descriptionAr: products.descriptionAr,
        descriptionEn: products.descriptionEn,
      })
      .from(products)
      .leftJoin(categories, eq(categories.id, products.categoryId))
      .where(eq(products.storeId, storeId))
      .orderBy(asc(products.createdAt));
    const csv = toCsv([
      ['name_ar', 'name_en', 'sku', 'price', 'sale_price', 'stock', 'status', 'category_slug', 'description_ar', 'description_en'],
      ...rows.map((r) => [
        r.nameAr,
        r.nameEn,
        r.sku,
        r.price,
        r.salePrice ?? '',
        r.stock,
        r.status,
        r.categorySlug ?? '',
        r.descriptionAr,
        r.descriptionEn,
      ]),
    ]);
    return csv;
  }

  async importCsv(storeId: string, actorEmail: string, csvText: string) {
    const rows = parseCsv(csvText);
    if (rows.length < 2) throw new BadRequestException('CSV_EMPTY');
    const header = rows[0]!.map((h) => h.trim().toLowerCase());
    const idx = (name: string) => header.indexOf(name);
    if (idx('name_ar') === -1 || idx('name_en') === -1 || idx('price') === -1) {
      throw new BadRequestException('CSV_HEADER_INVALID');
    }
    const catRows = await this.db
      .select({ id: categories.id, slug: categories.slug })
      .from(categories)
      .where(eq(categories.storeId, storeId));
    const categoryBySlug = new Map(catRows.map((c) => [c.slug, c.id]));

    let created = 0;
    let skipped = 0;
    for (const row of rows.slice(1)) {
      const nameAr = row[idx('name_ar')]?.trim();
      const nameEn = row[idx('name_en')]?.trim();
      const price = parseFloat(row[idx('price')] ?? '');
      if (!nameAr || !nameEn || !Number.isFinite(price)) {
        skipped += 1;
        continue;
      }
      try {
        await this.assertCanAdd(storeId);
      } catch {
        skipped += 1;
        continue;
      }
      const slug = await this.uniqueSlug(storeId, nameEn);
      const statusRaw = (row[idx('status')] ?? 'draft').trim();
      const status = ['draft', 'active', 'archived'].includes(statusRaw) ? (statusRaw as 'draft' | 'active' | 'archived') : 'draft';
      const saleRaw = row[idx('sale_price')];
      const sale = saleRaw ? parseFloat(saleRaw) : NaN;
      const catSlug = row[idx('category_slug')]?.trim();
      await this.db.insert(products).values({
        storeId,
        slug,
        nameAr,
        nameEn,
        descriptionAr: row[idx('description_ar')] ?? '',
        descriptionEn: row[idx('description_en')] ?? '',
        sku: row[idx('sku')] ?? '',
        price: money(price),
        salePrice: Number.isFinite(sale) && sale > 0 ? money(sale) : null,
        stock: parseInt(row[idx('stock')] ?? '0', 10) || 0,
        status,
        categoryId: catSlug ? (categoryBySlug.get(catSlug) ?? null) : null,
        images: [],
      });
      created += 1;
    }
    await this.cache.invalidate(storeId);
    void this.audit.log({ storeId, actorEmail, action: 'product.imported', entity: 'product', meta: { created, skipped } });
    return { created, skipped };
  }
}
