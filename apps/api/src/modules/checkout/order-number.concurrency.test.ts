import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import {
  carts,
  createDb,
  eq,
  paymentMethods,
  products,
  shippingMethods,
  stores,
} from '@dukkan/db';
import type { DbHandle } from '../../core/db.module';
import type { CacheService } from '../../core/cache.service';
import type { QueueService } from '../../core/queue.service';
import type { AuditService } from '../../core/audit.service';
import type { CartService } from '../cart/cart.service';
import type { StorefrontService } from '../storefront/storefront.service';
import { CheckoutService } from './checkout.service';

const DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://dukkan:dukkan@localhost:5433/dukkan';
const { db, client } = createDb(DATABASE_URL);

const STORE_SLUG = `order-number-test-${Date.now()}`;
let storeId: string;
let productId: string;
let shippingMethodId: string;
let cartId: string;

beforeAll(async () => {
  const [store] = await db
    .insert(stores)
    .values({ slug: STORE_SLUG, name: 'Order number test store', status: 'active' })
    .returning({ id: stores.id });
  storeId = store!.id;

  const [product] = await db
    .insert(products)
    .values({
      storeId,
      slug: `p-${Date.now()}`,
      nameAr: 'منتج اختبار',
      nameEn: 'Test product',
      price: '1000',
      stock: 1000,
      status: 'active',
    })
    .returning({ id: products.id });
  productId = product!.id;

  const [shipping] = await db
    .insert(shippingMethods)
    .values({ storeId, nameAr: 'شحن', nameEn: 'Shipping', fee: '0' })
    .returning({ id: shippingMethods.id });
  shippingMethodId = shipping!.id;

  await db.insert(paymentMethods).values({
    storeId,
    type: 'cod',
    nameAr: 'الدفع عند الاستلام',
    nameEn: 'Cash on delivery',
  });

  const [cart] = await db
    .insert(carts)
    .values({ storeId, token: randomUUID() })
    .returning({ id: carts.id });
  cartId = cart!.id;
});

afterAll(async () => {
  // Removing the store cascades to orders, order items, events, payments, products and carts.
  await db.delete(stores).where(eq(stores.id, storeId));
  await client.end();
});

function makeService(): CheckoutService {
  const store = { id: storeId, slug: STORE_SLUG, name: 'Order number test store', currency: 'IQD' };
  return new CheckoutService(
    { db } as unknown as DbHandle,
    { requireStore: async () => ({ store }) } as unknown as StorefrontService,
    {
      findCart: async () => ({ id: cartId }),
      view: async () => ({
        subtotal: 1000,
        items: [
          {
            productId,
            variantId: null,
            nameAr: 'منتج اختبار',
            nameEn: 'Test product',
            unitPrice: 1000,
            qty: 1,
            lineTotal: 1000,
          },
        ],
      }),
    } as unknown as CartService,
    { invalidate: async () => undefined } as unknown as CacheService,
    { enqueueOrderCreated: async () => undefined } as unknown as QueueService,
    { log: async () => undefined } as unknown as AuditService,
    { get: () => undefined } as unknown as ConfigService,
  );
}

describe('checkout order numbers', () => {
  it('allocates unique consecutive numbers for 20 concurrent checkouts of one store', async () => {
    const service = makeService();
    const stamp = Date.now();
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        service.checkout(STORE_SLUG, 'token', {
          email: `order-number-${stamp}-${i}@example.com`,
          name: 'Concurrent Buyer',
          phone: `077${String(stamp).slice(-7)}${String(i).padStart(2, '0')}`,
          city: 'بغداد',
          street: 'شارع الاختبار 1',
          shippingMethodId,
          paymentMethod: 'cod',
        }),
      ),
    );

    const numbers = results.map((r) => r.orderNumber).sort((a, b) => a - b);
    expect(numbers).toHaveLength(20);
    expect(new Set(numbers).size).toBe(20);
    expect(numbers[0]!).toBeGreaterThan(1000);
    expect(numbers[19]! - numbers[0]!).toBe(19);
  });
});
