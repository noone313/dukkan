import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql,
} from '@dukkan/db';
import {
  ABANDONED_DEFAULT_TEMPLATES,
  ABANDONED_MAX_LINES,
  ABANDONED_MAX_QTY,
  ABANDONED_MAX_TOTAL_QTY,
  ABANDONED_STATUSES,
  buildWhatsAppLink,
  formatAbandonedItems,
  generateRecoveryToken,
  isAbandoned,
  isRecoveryExpired,
  normalizeAbandonedPhone,
  recoveryExpiryAt,
  renderAbandonedMessage,
} from '@dukkan/shared';
import { enforceAbandonedOpenLimit } from './cap';
import { hashRecoveryToken } from './token';
import {
  abandonedCarts,
  cartItems,
  products,
  productVariants,
  storeSettings,
  stores,
} from '@dukkan/db';
import { DB, type DbHandle } from '../../core/db.module';
import { AuditService } from '../../core/audit.service';
import { CartService } from '../cart/cart.service';
import { StorefrontService } from '../storefront/storefront.service';
import { money } from '../../common/utils';
import { pageMeta } from '@dukkan/config';
import type { AbandonedCartItem, AbandonedCaptureInput } from '@dukkan/shared';

interface CapturableItem {
  productId: string;
  variantId?: string | null;
  qty: number;
}

interface ResolvedItem {
  productId: string;
  variantId: string | null;
  nameAr: string;
  nameEn: string;
  qty: number;
  unitPrice: number;
  stock: number;
}

interface SkippedItem {
  productId: string;
  name: string;
  reason: 'OUT_OF_STOCK' | 'UNAVAILABLE' | 'LIMIT';
}

@Injectable()
export class AbandonedService {
  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly storefront: StorefrontService,
    private readonly cart: CartService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  private get db() {
    return this.handle.db;
  }

  private unitPrice(
    product: { price: string; salePrice: string | null },
    variantPrice: string | null | undefined,
  ): number {
    if (variantPrice !== null && variantPrice !== undefined) return Number(variantPrice);
    if (product.salePrice !== null && product.salePrice !== undefined && Number(product.salePrice) < Number(product.price)) {
      return Number(product.salePrice);
    }
    return Number(product.price);
  }

  private async resolveCandidates(storeId: string, items: CapturableItem[]) {
    const productIds = [...new Set(items.map((item) => item.productId))];
    const variantIds = [...new Set(items.map((item) => item.variantId).filter((id): id is string => Boolean(id)))];
    const productRows = productIds.length
      ? await this.db
          .select({
            id: products.id,
            nameAr: products.nameAr,
            nameEn: products.nameEn,
            price: products.price,
            salePrice: products.salePrice,
            stock: products.stock,
            status: products.status,
          })
          .from(products)
          .where(and(eq(products.storeId, storeId), inArray(products.id, productIds), eq(products.status, 'active')))
      : [];
    const variantRows = variantIds.length
      ? await this.db
          .select({ id: productVariants.id, productId: productVariants.productId, price: productVariants.price, stock: productVariants.stock })
          .from(productVariants)
          .where(inArray(productVariants.id, variantIds))
      : [];

    const productMap = new Map(productRows.map((row) => [row.id, row]));
    const variantMap = new Map(variantRows.map((row) => [row.id, row]));

    const merged = new Map<string, ResolvedItem>();
    for (const input of items) {
      const product = productMap.get(input.productId);
      if (!product) continue;
      const variant = input.variantId ? variantMap.get(input.variantId) : null;
      if (input.variantId && (!variant || variant.productId !== input.productId)) continue;
      const key = `${input.productId}:${input.variantId ?? ''}`;
      const qty = Math.min(99, (merged.get(key)?.qty ?? 0) + input.qty);
      merged.set(key, {
        productId: input.productId,
        variantId: input.variantId ?? null,
        nameAr: product.nameAr,
        nameEn: product.nameEn,
        qty,
        unitPrice: this.unitPrice(product, variant?.price ?? null),
        stock: variant ? variant.stock : product.stock,
      });
    }
    return [...merged.values()];
  }

  async capture(slug: string, input: AbandonedCaptureInput) {
    const { store } = await this.storefront.requireStore(slug);
    const phone = normalizeAbandonedPhone(input.phone);
    if (!phone) throw new BadRequestException('INVALID_PHONE');

    const items = await this.resolveCandidates(store.id, input.items);
    if (items.length === 0) throw new BadRequestException('CART_EMPTY');

    const subtotal = Math.round(items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0) * 100) / 100;
    const snapshot: AbandonedCartItem[] = items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      nameAr: item.nameAr,
      nameEn: item.nameEn,
      qty: item.qty,
      unitPrice: item.unitPrice,
    }));

    const [existing] = await this.db
      .select()
      .from(abandonedCarts)
      .where(and(eq(abandonedCarts.storeId, store.id), eq(abandonedCarts.customerPhone, phone), eq(abandonedCarts.status, 'open')))
      .limit(1);

    const values = {
      storeId: store.id,
      customerPhone: phone,
      customerName: input.name?.trim() || null,
      items: snapshot,
      subtotal: money(subtotal),
      currency: store.currency,
      lastActivityAt: new Date(),
    };

    let currentId: string;
    if (existing) {
      const [updated] = await this.db
        .update(abandonedCarts)
        .set({
          ...values,
          recoveryTokenHash: existing.recoveryTokenHash,
          recoveryExpiresAt: existing.recoveryExpiresAt,
        })
        .where(eq(abandonedCarts.id, existing.id))
        .returning({ id: abandonedCarts.id });
      currentId = updated?.id ?? existing.id;
    } else {
      const [inserted] = await this.db
        .insert(abandonedCarts)
        .values({ ...values, recoveryTokenHash: null, recoveryExpiresAt: null, status: 'open' })
        .returning({ id: abandonedCarts.id });
      currentId = inserted!.id;
    }

    await enforceAbandonedOpenLimit(this.db, store.id, currentId);

    return {
      ok: true,
      subtotal,
      currency: store.currency,
      itemCount: items.reduce((sum, item) => sum + item.qty, 0),
    };
  }

  async recover(slug: string, token: string, cartToken: string | undefined) {
    const { store } = await this.storefront.requireStore(slug);
    const tokenHash = hashRecoveryToken(token);
    const [row] = await this.db
      .select()
      .from(abandonedCarts)
      .where(and(eq(abandonedCarts.recoveryTokenHash, tokenHash), eq(abandonedCarts.storeId, store.id)))
      .limit(1);
    if (!row || isRecoveryExpired(row.recoveryExpiresAt)) throw new NotFoundException('RECOVERY_INVALID');
    if (row.status === 'ordered') throw new ConflictException('RECOVERY_ORDERED');
    if (row.status === 'dismissed') throw new ConflictException('RECOVERY_DISMISSED');

    const snapshot = row.items as AbandonedCartItem[];
    const candidates = await this.resolveCandidates(store.id, snapshot);
    const available: ResolvedItem[] = [];
    const skipped: SkippedItem[] = [];
    for (const item of candidates) {
      if (item.stock <= 0) {
        skipped.push({ productId: item.productId, name: item.nameEn || item.nameAr, reason: 'OUT_OF_STOCK' });
        continue;
      }
      available.push({ ...item, qty: Math.min(item.qty, item.stock) });
    }
    // Items whose product/variant no longer resolve are not in `candidates` at all.
    const known = new Set(candidates.map((item) => item.productId + ':' + item.variantId));
    for (const item of snapshot) {
      if (!known.has(item.productId + ':' + item.variantId)) {
        skipped.push({
          productId: item.productId,
          name: item.nameEn || item.nameAr,
          reason: 'UNAVAILABLE',
        });
      }
    }

    if (available.length === 0) {
      return { ok: false as const, code: 'RECOVERY_UNAVAILABLE' as const, skipped };
    }

    const { cart, token: cartTokenValue } = await this.cart.ensureCart(store.id, cartToken);
    const existingRows = await this.db.select().from(cartItems).where(eq(cartItems.cartId, cart.id));
    const existingMap = new Map(existingRows.map((item) => [`${item.productId}:${item.variantId ?? ''}`, item]));
    let lineCount = existingRows.length;
    let totalQty = existingRows.reduce((sum, item) => sum + item.qty, 0);

    for (const item of available) {
      const key = `${item.productId}:${item.variantId ?? ''}`;
      const existing = existingMap.get(key);
      const currentQty = existing?.qty ?? 0;
      const isNew = !existing;
      const remaining = ABANDONED_MAX_TOTAL_QTY - totalQty;

      if ((isNew && lineCount >= ABANDONED_MAX_LINES) || remaining <= 0) {
        skipped.push({ productId: item.productId, name: item.nameEn || item.nameAr, reason: 'LIMIT' });
        continue;
      }

      const nextQty = Math.min(currentQty + item.qty, ABANDONED_MAX_QTY, item.stock, remaining);
      if (nextQty <= currentQty) {
        skipped.push({ productId: item.productId, name: item.nameEn || item.nameAr, reason: 'LIMIT' });
        continue;
      }

      if (isNew) lineCount += 1;
      totalQty += nextQty - currentQty;
      if (existing) {
        await this.db.update(cartItems).set({ qty: nextQty }).where(eq(cartItems.id, existing.id));
      } else {
        await this.db.insert(cartItems).values({ cartId: cart.id, productId: item.productId, variantId: item.variantId, qty: nextQty });
      }
    }

    await this.db
      .update(abandonedCarts)
      .set({ status: 'recovered', lastActivityAt: new Date() })
      .where(eq(abandonedCarts.id, row.id));

    const view = await this.cart.view(cart.id);
    return { ok: true as const, cartToken: cartTokenValue, items: view.items, subtotal: view.subtotal, count: view.count, skipped };
  }

  private mapRow(row: typeof abandonedCarts.$inferSelect) {
    return {
      id: row.id,
      storeId: row.storeId,
      customerPhone: row.customerPhone,
      customerName: row.customerName,
      items: row.items,
      subtotal: Number(row.subtotal),
      currency: row.currency,
      status: row.status,
      lastActivityAt: row.lastActivityAt,
      createdAt: row.createdAt,
      contactedAt: row.contactedAt,
      orderId: row.orderId,
      itemCount: (row.items as AbandonedCartItem[]).reduce((sum, item) => sum + item.qty, 0),
      isAbandoned: isAbandoned(row.lastActivityAt),
    };
  }

  async list(storeId: string, query: Record<string, string | undefined>) {
    const limit = Math.min(Number(query.limit ?? 50) || 50, 100);
    const page = Math.max(Number(query.page ?? 1) || 1, 1);
    const offset = (page - 1) * limit;

    const conditions = [eq(abandonedCarts.storeId, storeId)];
    if (query.status && (ABANDONED_STATUSES as readonly string[]).includes(query.status)) {
      conditions.push(eq(abandonedCarts.status, query.status as (typeof ABANDONED_STATUSES)[number]));
    }
    if (query.abandonedOnly === 'true' || query.abandonedOnly === '1') {
      conditions.push(sql`${abandonedCarts.status} = 'open' AND ${abandonedCarts.lastActivityAt} < now() - interval '60 minutes'`);
    }
    if (query.q?.trim()) {
      const term = `%${query.q.trim()}%`;
      conditions.push(or(ilike(abandonedCarts.customerPhone, term), ilike(abandonedCarts.customerName, term))!);
    }
    const where = and(...conditions);

    const [rows, totalRow] = await Promise.all([
      this.db
        .select()
        .from(abandonedCarts)
        .where(where)
        .orderBy(desc(abandonedCarts.lastActivityAt))
        .limit(limit)
        .offset(offset),
      this.db.select({ value: count() }).from(abandonedCarts).where(where),
    ]);

    return {
      items: rows.map((row) => this.mapRow(row)),
      meta: pageMeta(Number(totalRow[0]?.value ?? 0), { page, limit, offset }),
    };
  }

  async contact(storeId: string, id: string, actorEmail: string) {
    const [row] = await this.db
      .select({ cart: abandonedCarts, store: stores, templates: storeSettings.whatsappTemplates })
      .from(abandonedCarts)
      .innerJoin(stores, eq(stores.id, abandonedCarts.storeId))
      .leftJoin(storeSettings, eq(storeSettings.storeId, abandonedCarts.storeId))
      .where(and(eq(abandonedCarts.id, id), eq(abandonedCarts.storeId, storeId)))
      .limit(1);
    if (!row) throw new NotFoundException('CART_NOT_FOUND');
    if (row.cart.status === 'ordered') throw new ConflictException('ALREADY_ORDERED');
    if (row.cart.status === 'dismissed') throw new ConflictException('CART_DISMISSED');

    const now = new Date();
    const token = generateRecoveryToken();
    const tokenHash = hashRecoveryToken(token);
    const expiresAt = recoveryExpiryAt(now);
    const locale = row.store.defaultLocale === 'en' ? 'en' : 'ar';
    const custom = row.templates?.abandoned;
    const template =
      custom?.[locale]?.trim() || custom?.ar?.trim() || ABANDONED_DEFAULT_TEMPLATES[locale];
    const customer = row.cart.customerName?.trim() || this.displayPhone(row.cart.customerPhone);
    const total = new Intl.NumberFormat(locale === 'ar' ? 'ar' : 'en', {
      style: 'currency',
      currency: row.cart.currency,
      maximumFractionDigits: 0,
    }).format(Number(row.cart.subtotal));
    const link = `${this.config.get('WEB_URL') ?? 'http://localhost:3000'}/${locale}/s/${row.store.slug}/cart/recover/${token}`;
    const message = renderAbandonedMessage(template, {
      customer,
      store: row.store.name,
      items: formatAbandonedItems(row.cart.items as AbandonedCartItem[], locale, 6),
      total,
      link,
    });
    const href = buildWhatsAppLink(row.cart.customerPhone, message);
    if (!href) throw new BadRequestException('INVALID_PHONE');

    const [updated] = await this.db
      .update(abandonedCarts)
      .set({ recoveryTokenHash: tokenHash, recoveryExpiresAt: expiresAt, contactedAt: now })
      .where(eq(abandonedCarts.id, row.cart.id))
      .returning({ id: abandonedCarts.id });
    if (!updated) throw new NotFoundException('CART_NOT_FOUND');
    void this.audit.log({
      storeId,
      actorEmail,
      action: 'abandoned_cart.contact',
      entity: 'abandoned_cart',
      entityId: row.cart.id,
      meta: { locale, phone: row.cart.customerPhone },
    });

    return { href, message, link, contactedAt: now, recoveryExpiresAt: expiresAt };
  }

  async dismiss(storeId: string, id: string, actorEmail: string) {
    const [row] = await this.db
      .update(abandonedCarts)
      .set({ status: 'dismissed' })
      .where(and(eq(abandonedCarts.id, id), eq(abandonedCarts.storeId, storeId), inArray(abandonedCarts.status, ['open', 'recovered'])))
      .returning();
    if (!row) throw new NotFoundException('CART_NOT_FOUND');
    void this.audit.log({
      storeId,
      actorEmail,
      action: 'abandoned_cart.dismiss',
      entity: 'abandoned_cart',
      entityId: row.id,
      meta: {},
    });
    return this.mapRow(row);
  }

  async remove(storeId: string, id: string, actorEmail: string) {
    const [row] = await this.db
      .delete(abandonedCarts)
      .where(and(eq(abandonedCarts.id, id), eq(abandonedCarts.storeId, storeId)))
      .returning({ id: abandonedCarts.id });
    if (!row) throw new NotFoundException('CART_NOT_FOUND');
    void this.audit.log({
      storeId,
      actorEmail,
      action: 'abandoned_cart.remove',
      entity: 'abandoned_cart',
      entityId: id,
      meta: {},
    });
    return { ok: true };
  }

  private displayPhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (/^9647\d{9}$/.test(digits)) return `0${digits.slice(3)}`;
    return phone;
  }
}