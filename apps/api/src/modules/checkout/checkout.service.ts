import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, eq, gte, inArray, sql } from '@dukkan/db';
import { normalizeAbandonedPhone } from '@dukkan/shared';
import {
  abandonedCarts,
  cartItems,
  carts,
  coupons,
  customers,
  orderEvents,
  orderItems,
  orders,
  paymentMethods,
  payments,
  productVariants,
  products,
  shippingMethods,
  stores,
} from '@dukkan/db';
import { calculateTotals, validateCoupon } from '@dukkan/config';
import { DB, type DbHandle } from '../../core/db.module';
import { CacheService } from '../../core/cache.service';
import { QueueService, type WebhookJob } from '../../core/queue.service';
import { AuditService } from '../../core/audit.service';
import { CartService } from '../cart/cart.service';
import { StorefrontService } from '../storefront/storefront.service';
import { generateTrackingCode, money, storeBaseUrl } from '../../common/utils';
import { MockCardProvider, CodProvider } from './payment.provider';

const ORDER_NUMBER_MAX_ATTEMPTS = 3;

// Drizzle wraps driver errors, so walk the cause chain for the pg unique violation
// on orders_store_number_uq (orders_store_number_uq is the concurrency guard).
function isOrderNumberConflict(err: unknown): boolean {
  let cur: unknown = err;
  for (let depth = 0; depth < 5 && cur && typeof cur === 'object'; depth++) {
    const e = cur as { code?: string; constraint?: string; constraint_name?: string; message?: string; cause?: unknown };
    const constraint = e.constraint ?? e.constraint_name;
    if (
      e.code === '23505' &&
      (constraint === 'orders_store_number_uq' ||
        (typeof e.message === 'string' && e.message.includes('orders_store_number_uq')))
    ) {
      return true;
    }
    cur = e.cause;
  }
  return false;
}

export interface CheckoutInput {
  email: string;
  name: string;
  phone: string;
  city: string;
  street: string;
  notes?: string;
  shippingMethodId: string;
  paymentMethod: 'card' | 'cod';
  couponCode?: string;
  card?: { number: string; expiry: string; cvc: string };
}

@Injectable()
export class CheckoutService {
  private card = new MockCardProvider();
  private cod = new CodProvider();

  constructor(
    @Inject(DB) private readonly handle: DbHandle,
    private readonly storefront: StorefrontService,
    private readonly cart: CartService,
    private readonly cache: CacheService,
    private readonly queue: QueueService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  private get db() {
    return this.handle.db;
  }

  async checkout(slug: string, cartToken: string | undefined, input: CheckoutInput) {
    const { store } = await this.storefront.requireStore(slug);

    const cartRow = await this.cart.findCart(store.id, cartToken);
    if (!cartRow) throw new BadRequestException('CART_EMPTY');
    const cartView = await this.cart.view(cartRow.id);
    if (!cartView.items.length) throw new BadRequestException('CART_EMPTY');

    // Per (store + phone) checkout limit: keeps abuse protection without blocking whole
    // carrier NAT IPs. Configurable via env; set 0 to disable.
    const phoneLimit = Number(this.config.get('CHECKOUT_PHONE_LIMIT') ?? 5);
    if (phoneLimit > 0) {
      const phoneWindowMs = Number(this.config.get('CHECKOUT_PHONE_WINDOW_MS') ?? 10 * 60_000);
      const rawPhone = input.phone.trim();
      const canonical = normalizeAbandonedPhone(input.phone);
      const candidates = Array.from(new Set([rawPhone, canonical, canonical ? `0${canonical.slice(3)}` : null].filter((p): p is string => Boolean(p))));
      const [recent] = await this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(orders)
        .where(
          and(
            eq(orders.storeId, store.id),
            inArray(orders.phone, candidates),
            gte(orders.createdAt, new Date(Date.now() - phoneWindowMs)),
          ),
        );
      if (Number(recent?.count ?? 0) >= phoneLimit) {
        throw new HttpException('CHECKOUT_PHONE_RATE_LIMITED', HttpStatus.TOO_MANY_REQUESTS);
      }
    }

    const [method] = await this.db
      .select()
      .from(shippingMethods)
      .where(and(eq(shippingMethods.id, input.shippingMethodId), eq(shippingMethods.storeId, store.id), eq(shippingMethods.isActive, true)))
      .limit(1);
    if (!method) throw new BadRequestException('SHIPPING_METHOD_INVALID');

    const [pm] = await this.db
      .select()
      .from(paymentMethods)
      .where(and(eq(paymentMethods.storeId, store.id), eq(paymentMethods.type, input.paymentMethod), eq(paymentMethods.isActive, true)))
      .limit(1);
    if (!pm) throw new BadRequestException('PAYMENT_METHOD_INVALID');

    if (input.paymentMethod === 'card' && !input.card) {
      throw new BadRequestException('CARD_REQUIRED');
    }

    let coupon: { type: 'percent' | 'fixed'; value: number; code: string; id: string } | null = null;
    if (input.couponCode?.trim()) {
      const [row] = await this.db
        .select()
        .from(coupons)
        .where(and(eq(coupons.storeId, store.id), eq(coupons.code, input.couponCode.toUpperCase().trim())))
        .limit(1);
      if (!row) throw new BadRequestException('COUPON_INVALID');
      const check = validateCoupon(
        { ...row, value: Number(row.value), minSubtotal: Number(row.minSubtotal) },
        cartView.subtotal,
      );
      if (!check.ok) throw new BadRequestException(check.error);
      coupon = { type: row.type, value: Number(row.value), code: row.code, id: row.id };
    }

    const totals = calculateTotals(
      cartView.items.map((i) => ({ price: i.unitPrice, qty: i.qty })),
      coupon,
      Number(method.fee),
    );

    const isCard = input.paymentMethod === 'card';
    let paymentRef = '';
    if (isCard) {
      const result = await this.card.charge({
        amount: totals.total,
        currency: store.currency,
        card: input.card,
        reference: `order-${Date.now()}`,
      });
      if (result.status === 'failed') throw new BadRequestException(result.error ?? 'PAYMENT_FAILED');
      paymentRef = result.reference;
    } else {
      const result = await this.cod.charge({ amount: totals.total, currency: store.currency, reference: `order-${Date.now()}` });
      paymentRef = result.reference;
    }

    const createOrder = () => this.db.transaction(async (tx) => {
      // Serialize order-number allocation per store. pg_advisory_xact_lock is released on
      // commit/rollback, so the next transaction sees the previous committed max(number).
      // Existing numbers and the max+1 format stay unchanged.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${store.id})::bigint)`);

      let customerId: string | null = null;
      const [existingCustomer] = await tx
        .select()
        .from(customers)
        .where(and(eq(customers.storeId, store.id), eq(customers.email, input.email.toLowerCase().trim())))
        .limit(1);
      if (existingCustomer) {
        customerId = existingCustomer.id;
      } else {
        const [created] = await tx
          .insert(customers)
          .values({
            storeId: store.id,
            email: input.email.toLowerCase().trim(),
            name: input.name.trim(),
            phone: input.phone,
          })
          .returning({ id: customers.id });
        customerId = created!.id;
      }

      const [last] = await tx
        .select({ max: sql<number>`coalesce(max(${orders.number}), 1000)` })
        .from(orders)
        .where(eq(orders.storeId, store.id));
      const number = Number(last?.max ?? 1000) + 1;

      const status = isCard ? 'paid' : 'pending';
      const [order] = await tx
        .insert(orders)
        .values({
          storeId: store.id,
          number,
          trackingCode: generateTrackingCode(),
          customerId,
          email: input.email.toLowerCase().trim(),
          phone: input.phone,
          shippingName: input.name.trim(),
          address: { city: input.city, street: input.street, notes: input.notes },
          status,
          paymentMethod: input.paymentMethod,
          paymentStatus: isCard ? 'paid' : 'pending',
          subtotal: money(totals.subtotal),
          discount: money(totals.discount),
          shippingFee: money(totals.shipping),
          total: money(totals.total),
          currency: store.currency,
          couponCode: coupon?.code ?? null,
          notes: input.notes ?? null,
        })
        .returning({ id: orders.id });
      if (!order) throw new BadRequestException('ORDER_CREATE_FAILED');

      for (const item of cartView.items) {
        await tx.insert(orderItems).values({
          orderId: order.id,
          productId: item.productId,
          variantId: item.variantId,
          nameAr: item.nameAr,
          nameEn: item.nameEn,
          sku: '',
          unitPrice: money(item.unitPrice),
          qty: item.qty,
          total: money(item.lineTotal),
        });

        // FIX: variant items check/decrement only variant stock (cart service uses variant stock as source of truth)
        if (item.variantId) {
          const v = await tx
            .update(productVariants)
            .set({ stock: sql`${productVariants.stock} - ${item.qty}` })
            .where(and(eq(productVariants.id, item.variantId), gte(productVariants.stock, item.qty)))
            .returning({ id: productVariants.id });
          if (!v.length) throw new BadRequestException('OUT_OF_STOCK');
        } else {
          const updated = await tx
            .update(products)
            .set({ stock: sql`${products.stock} - ${item.qty}`, updatedAt: new Date() })
            .where(and(eq(products.id, item.productId), gte(products.stock, item.qty)))
            .returning({ id: products.id });
          if (!updated.length) throw new BadRequestException('OUT_OF_STOCK');
        }
      }

      await tx.insert(orderEvents).values({
        orderId: order.id,
        type: status,
        message: `status:${status}`,
        actor: 'customer',
      });
      if (isCard) {
        await tx.insert(orderEvents).values({
          orderId: order.id,
          type: 'paid',
          message: 'payment captured',
          actor: 'system',
        });
      }

      await tx.insert(payments).values({
        orderId: order.id,
        provider: isCard ? 'mock_card' : 'cod',
        status: isCard ? 'captured' : 'pending',
        amount: money(totals.total),
        reference: paymentRef,
      });

      if (coupon) {
        await tx
          .update(coupons)
          .set({ usedCount: sql`${coupons.usedCount} + 1` })
          .where(eq(coupons.id, coupon.id));
      }

      await tx.delete(cartItems).where(eq(cartItems.cartId, cartRow.id));
      await tx.delete(carts).where(eq(carts.id, cartRow.id));

      const canonicalPhone = normalizeAbandonedPhone(input.phone);
      if (canonicalPhone) {
        await tx
          .update(abandonedCarts)
          .set({ status: 'ordered', orderId: order.id, lastActivityAt: new Date() })
          .where(and(
            eq(abandonedCarts.storeId, store.id),
            eq(abandonedCarts.customerPhone, canonicalPhone),
            eq(abandonedCarts.status, 'open'),
          ));
      }

      return order!.id;
    });

    let orderId: string | undefined;
    let lastError: unknown;
    for (let attempt = 0; attempt < ORDER_NUMBER_MAX_ATTEMPTS; attempt++) {
      try {
        orderId = await createOrder();
        break;
      } catch (err) {
        if (!isOrderNumberConflict(err) || attempt === ORDER_NUMBER_MAX_ATTEMPTS - 1) throw err;
        lastError = err;
      }
    }
    if (!orderId) throw lastError ?? new BadRequestException('ORDER_CREATE_FAILED');

    await this.cache.invalidate(store.id);

    const [created] = await this.db
      .select({ number: orders.number })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    const orderNumber = created?.number ?? 0;

    const emailPayload = {
      storeName: store.name,
      storeSlug: store.slug,
      currency: store.currency,
      orderNumber,
      customerName: input.name,
      email: input.email,
      subtotal: money(totals.subtotal),
      discount: money(totals.discount),
      shippingFee: money(totals.shipping),
      total: money(totals.total),
      status: isCard ? 'paid' : 'pending',
      items: cartView.items.map((i) => ({ nameAr: i.nameAr, nameEn: i.nameEn, qty: i.qty, total: money(i.lineTotal) })),
      webUrl: storeBaseUrl(
        this.config.get('WEB_URL') ?? 'http://localhost:3000',
        store.slug,
        'ar',
        this.config.get('ENABLE_SUBDOMAINS') === 'true',
      ),
    };
    const webhooks: WebhookJob[] = [
      {
        storeId: store.id,
        event: 'order.created',
        data: { orderId, number: orderNumber, total: totals.total, currency: store.currency, email: input.email },
      },
      ...(isCard
        ? [
            {
              storeId: store.id,
              event: 'order.paid',
              data: { orderId, total: totals.total, currency: store.currency, method: 'card' },
            },
          ]
        : []),
    ];
    void this.queue.enqueueOrderCreated({
      email: { type: 'order-confirmation', to: input.email, payload: emailPayload },
      webhooks,
    });
    void this.audit.log({
      storeId: store.id,
      actorEmail: input.email,
      action: 'order.created',
      entity: 'order',
      entityId: orderId,
      meta: { total: totals.total, paymentMethod: input.paymentMethod },
    });

    return { orderId, orderNumber, email: input.email };
  }
}
