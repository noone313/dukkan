import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, count, createDb, eq, abandonedCarts, stores } from '@dukkan/db';
import { generateRecoveryToken } from '@dukkan/shared';
import { enforceAbandonedOpenLimit } from './cap';
import { hashRecoveryToken } from './token';
import { cleanupAbandonedCarts } from '../../core/abandoned-cleanup';

const DATABASE_URL =
  process.env.DATABASE_URL ?? 'postgres://dukkan:dukkan@localhost:5433/dukkan';
const { db, client } = createDb(DATABASE_URL);

let capStoreId: string;
let cleanupStoreId: string;

async function createStore(suffix: string): Promise<string> {
  const [store] = await db
    .insert(stores)
    .values({ slug: `abandoned-test-${suffix}-${Date.now()}`, name: 'Abandoned Test Store', status: 'active' })
    .returning({ id: stores.id });
  if (!store) throw new Error('failed to create test store');
  return store.id;
}

async function addCart(
  storeId: string,
  customerPhone: string,
  status: 'open' | 'recovered' | 'ordered' | 'dismissed',
  lastActivityAt: Date,
) {
  await db.insert(abandonedCarts).values({
    storeId,
    customerPhone,
    items: [],
    subtotal: 0,
    currency: 'IQD',
    status,
    lastActivityAt,
  });
}

async function openCount(storeId: string): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(abandonedCarts)
    .where(and(eq(abandonedCarts.storeId, storeId), eq(abandonedCarts.status, 'open')));
  return Number(row?.value ?? 0);
}

beforeAll(async () => {
  capStoreId = await createStore('cap');
  cleanupStoreId = await createStore('cleanup');
});

afterAll(async () => {
  await db.delete(abandonedCarts).where(eq(abandonedCarts.storeId, capStoreId));
  await db.delete(abandonedCarts).where(eq(abandonedCarts.storeId, cleanupStoreId));
  await db.delete(stores).where(eq(stores.id, capStoreId));
  await db.delete(stores).where(eq(stores.id, cleanupStoreId));
  await client.end();
});

describe('abandoned recovery tokens', () => {
  it('hashes tokens with sha256 hex and never keeps the plaintext', () => {
    const token = generateRecoveryToken();
    const hash = hashRecoveryToken(token);
    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(createHash('sha256').update(token).digest('hex'));
    expect(hash).not.toBe(token);
  });
});

describe('abandoned store limit', () => {
  it('evicts the oldest open carts when a store exceeds 1000', async () => {
    const now = Date.now();
    const rows = Array.from({ length: 1001 }, (_, index) => ({
      storeId: capStoreId,
      customerPhone: `9647${String(index).padStart(9, '0')}`,
      items: [] as never[],
      subtotal: 0,
      currency: 'IQD',
      status: 'open' as const,
      lastActivityAt: new Date(now - (1001 - index) * 60_000),
    }));
    await db.insert(abandonedCarts).values(rows);

    const evicted = await enforceAbandonedOpenLimit(db, capStoreId, null);
    expect(evicted).toBe(1);
    expect(await openCount(capStoreId)).toBe(1000);

    const [oldest] = await db
      .select({ id: abandonedCarts.id })
      .from(abandonedCarts)
      .where(eq(abandonedCarts.customerPhone, rows[0]!.customerPhone))
      .limit(1);
    expect(oldest).toBeUndefined();
  });
});

describe('abandoned cleanup', () => {
  it('deletes old open/dismissed carts after 30 days and old ordered carts after 90', async () => {
    const now = new Date('2026-12-21T12:00:00.000Z');
    const day = 24 * 60 * 60 * 1000;
    await addCart(cleanupStoreId, '9647700000001', 'open', new Date(now.getTime() - 40 * day));
    await addCart(cleanupStoreId, '9647700000002', 'open', new Date(now.getTime() - 1 * day));
    await addCart(cleanupStoreId, '9647700000003', 'dismissed', new Date(now.getTime() - 40 * day));
    await addCart(cleanupStoreId, '9647700000004', 'dismissed', new Date(now.getTime() - 1 * day));
    await addCart(cleanupStoreId, '9647700000005', 'ordered', new Date(now.getTime() - 100 * day));
    await addCart(cleanupStoreId, '9647700000006', 'ordered', new Date(now.getTime() - 10 * day));
    await addCart(cleanupStoreId, '9647700000007', 'recovered', new Date(now.getTime() - 100 * day));

    const result = await cleanupAbandonedCarts(db, now);
    expect(result).toEqual({ open: 1, dismissed: 1, ordered: 1 });

    const remaining = await db
      .select({ customerPhone: abandonedCarts.customerPhone, status: abandonedCarts.status })
      .from(abandonedCarts)
      .where(eq(abandonedCarts.storeId, cleanupStoreId));
    expect(remaining).toHaveLength(4);
    expect(remaining.map((row) => row.customerPhone).sort()).toEqual([
      '9647700000002',
      '9647700000004',
      '9647700000006',
      '9647700000007',
    ]);
  });
});