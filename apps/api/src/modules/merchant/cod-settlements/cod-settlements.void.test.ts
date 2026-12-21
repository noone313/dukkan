import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  and,
  auditLog,
  codSettlementLines,
  codSettlements,
  createDb,
  eq,
  orders,
  stores,
} from '@dukkan/db';
import type { DbHandle } from '../../../core/db.module';
import { CodSettlementsService } from './cod-settlements.service';

const DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://dukkan:dukkan@localhost:5433/dukkan';
const { db, client } = createDb(DATABASE_URL);
const service = new CodSettlementsService({ db } as unknown as DbHandle);

const ACTOR_ID = randomUUID();
const ACTOR_EMAIL = 'cod-void-test@example.com';

let storeId: string;
let orderId: string;
let settlementId: string;
let draftId: string;

const totals = {
  rowCount: 1,
  matched: 1,
  amountMismatch: 0,
  notFound: 0,
  duplicate: 0,
  alreadySettled: 0,
  collectedTotal: '10000',
  expectedTotal: '10000',
};

beforeAll(async () => {
  const [store] = await db
    .insert(stores)
    .values({ slug: `cod-void-test-${Date.now()}`, name: 'COD void test store', status: 'active' })
    .returning({ id: stores.id });
  storeId = store!.id;

  const [order] = await db
    .insert(orders)
    .values({
      storeId,
      number: Math.floor(Math.random() * 1_000_000_000),
      trackingCode: `CV${Date.now()}`,
      email: 'cod-void-customer@example.com',
      phone: '9647700000000',
      shippingName: 'COD Void Customer',
      address: { city: 'Baghdad', street: 'Test street' },
      status: 'delivered',
      paymentMethod: 'cod',
      subtotal: '10000',
      total: '10000',
    })
    .returning({ id: orders.id });
  orderId = order!.id;

  const [settlement] = await db
    .insert(codSettlements)
    .values({
      storeId,
      courierName: 'Void Express',
      fileName: 'void-test.csv',
      fileHash: randomUUID(),
      status: 'confirmed',
      totals,
      createdBy: ACTOR_EMAIL,
      confirmedAt: new Date(),
    })
    .returning({ id: codSettlements.id });
  settlementId = settlement!.id;

  await db.insert(codSettlementLines).values({
    settlementId,
    storeId,
    rowNumber: 2,
    reference: '1',
    referenceType: 'order_number',
    collectedAmount: '10000',
    matchStatus: 'matched',
    orderId,
    expectedAmount: '10000',
    note: 'OK',
  });
  await db
    .update(orders)
    .set({ codSettledAt: new Date(), codSettlementId: settlementId })
    .where(eq(orders.id, orderId));

  const [draft] = await db
    .insert(codSettlements)
    .values({
      storeId,
      courierName: 'Void Express',
      fileName: 'draft.csv',
      fileHash: randomUUID(),
      status: 'draft',
      totals,
      createdBy: ACTOR_EMAIL,
    })
    .returning({ id: codSettlements.id });
  draftId = draft!.id;
});

afterAll(async () => {
  await db.delete(auditLog).where(eq(auditLog.storeId, storeId));
  await db.delete(codSettlementLines).where(eq(codSettlementLines.storeId, storeId));
  await db.delete(orders).where(eq(orders.storeId, storeId));
  await db.delete(codSettlements).where(eq(codSettlements.storeId, storeId));
  await db.delete(stores).where(eq(stores.id, storeId));
  await client.end();
});

describe('voiding a COD settlement', () => {
  it('marks the settlement voided and returns its orders to unsettled', async () => {
    const result = await service.void(storeId, ACTOR_ID, ACTOR_EMAIL, settlementId, {
      reason: 'Courier statement was wrong',
    });

    expect(result.ordersReturned).toBe(1);
    expect(result.settlement).toMatchObject({
      id: settlementId,
      status: 'voided',
      voidedBy: ACTOR_EMAIL,
      voidReason: 'Courier statement was wrong',
    });
    expect(result.settlement.voidedAt).not.toBeNull();

    const [order] = await db
      .select({ codSettledAt: orders.codSettledAt, codSettlementId: orders.codSettlementId })
      .from(orders)
      .where(eq(orders.id, orderId));
    expect(order).toEqual({ codSettledAt: null, codSettlementId: null });

    const [audit] = await db
      .select({ action: auditLog.action, meta: auditLog.meta })
      .from(auditLog)
      .where(and(eq(auditLog.storeId, storeId), eq(auditLog.entityId, settlementId)));
    expect(audit.action).toBe('cod_settlement.voided');
    expect(audit.meta).toMatchObject({
      settlementId,
      reason: 'Courier statement was wrong',
      orderCount: 1,
    });
  });

  it('rejects voiding an already voided settlement, a draft, or another store', async () => {
    await expect(
      service.void(storeId, ACTOR_ID, ACTOR_EMAIL, settlementId, { reason: 'again' }),
    ).rejects.toMatchObject({ message: 'SETTLEMENT_NOT_CONFIRMED' });

    await expect(
      service.void(storeId, ACTOR_ID, ACTOR_EMAIL, draftId, { reason: 'draft' }),
    ).rejects.toMatchObject({ message: 'SETTLEMENT_NOT_CONFIRMED' });

    await expect(
      service.void(randomUUID(), ACTOR_ID, ACTOR_EMAIL, settlementId, { reason: 'other store' }),
    ).rejects.toMatchObject({ message: 'SETTLEMENT_NOT_CONFIRMED' });
  });
});
