import { execFileSync } from 'node:child_process';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { authenticate, auraStoreId, loginAsOwner } from './appearance';

const PRODUCT_PRICE = 25000;
const CSV_NAME = 'e2e-cod-settlement.csv';

interface MerchantOrder {
  id: string;
  number: number;
  trackingCode: string;
  phone: string;
  total: string;
  paymentMethod: string;
  status: string;
  codSettledAt: string | null;
  codSettlementId: string | null;
}

interface SettlementLine {
  rowNumber: number;
  reference: string;
  referenceType: string;
  collectedAmount: string;
  expectedAmount: string | null;
  matchStatus: string;
  orderId: string | null;
  note: string | null;
}

interface SettlementDetail {
  settlement: {
    id: string;
    status: 'draft' | 'confirmed';
    courierName: string;
    fileName: string;
    totals: Record<string, number | string>;
  };
  lines: SettlementLine[];
}

const phone = (n: number) => `0771${String(n).padStart(7, '0')}`;
const canonical = (local: string) => `964${local.slice(1)}`;

const MAPPING = {
  orderNumberColumn: 'order_number',
  trackingCodeColumn: 'tracking_code',
  phoneColumn: 'phone',
  amountColumn: 'amount',
  deliveryFeeColumn: 'delivery_fee',
  statusColumn: 'status',
};

function csv(rows: Array<Record<string, string | number>>): Buffer {
  const escape = (value: string) =>
    /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  const header = ['order_number', 'tracking_code', 'phone', 'amount', 'delivery_fee', 'status'];
  const lines = [header, ...rows.map((row) => header.map((column) => escape(String(row[column] ?? ''))))];
  return Buffer.from(`\uFEFF${lines.map((line) => line.join(',')).join('\r\n')}\r\n`, 'utf8');
}

function csvFor(orders: Record<string, MerchantOrder>, entries: Array<{
  order?: MerchantOrder;
  number?: string;
  amount?: number;
  phone?: string;
  status?: string;
}>): Buffer {
  return csv(
    entries.map((entry) => ({
      order_number: entry.order?.number ?? entry.number ?? '',
      tracking_code: entry.order?.trackingCode ?? '',
      phone: entry.phone ?? entry.order?.phone ?? '',
      amount: entry.amount ?? entry.order?.total ?? '0',
      delivery_fee: '0',
      status: entry.status ?? 'delivered',
    })),
  );
}

async function loginEmail(context: BrowserContext, email: string, password: string) {
  const res = await context.request.post('/api/auth/login', { data: { email, password } });
  expect(res.ok(), `login failed for ${email}: ${res.status()} ${await res.text()}`).toBeTruthy();
  await context.addCookies(await context.cookies());
}

function minor(value: string): number {
  const [whole, fraction = ''] = value.split('.');
  return Number(whole) * 100 + Number(`${fraction}00`.slice(0, 2));
}

async function createOrder(
  owner: BrowserContext,
  storeId: string,
  shippingMethodId: string,
  productId: string,
  paymentMethod: 'cod' | 'card',
  qty: number,
  phoneLocal: string,
  card?: { number: string; expiry: string; cvc: string },
): Promise<MerchantOrder> {
  const add = await owner.request.post('/api/storefront/aura/cart/items', {
    data: { productId, qty },
  });
  expect(add.ok(), `add to cart failed: ${add.status()} ${await add.text()}`).toBeTruthy();

  const checkout = await owner.request.post('/api/storefront/aura/checkout', {
    data: {
      email: `e2e-cod-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
      name: 'COD E2E Customer',
      phone: phoneLocal,
      city: 'Baghdad',
      street: 'E2E COD Street',
      shippingMethodId,
      paymentMethod,
      ...(card ? { card } : {}),
    },
  });
  let response = checkout;
  // The checkout endpoint is IP-throttled (20/min); retry briefly when a full suite or a
  // re-run lands inside the previous run's window.
  for (let attempt = 0; response.status() === 429 && attempt < 5; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    response = await owner.request.post('/api/storefront/aura/checkout', {
      data: {
        email: `e2e-cod-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`,
        name: 'COD E2E Customer',
        phone: phoneLocal,
        city: 'Baghdad',
        street: 'E2E COD Street',
        shippingMethodId,
        paymentMethod,
        ...(card ? { card } : {}),
      },
    });
  }
  expect(response.ok(), `checkout failed: ${response.status()} ${await response.text()}`).toBeTruthy();
  const { orderId } = (await response.json()) as { orderId: string };

  const detail = await owner.request.get(`/api/merchant/orders/${orderId}`, {
    headers: { 'x-store-id': storeId },
  });
  expect(detail.ok(), `order detail failed: ${detail.status()} ${await detail.text()}`).toBeTruthy();
  const body = (await detail.json()) as { order: MerchantOrder };
  return body.order;
}

async function markDelivered(owner: BrowserContext, storeId: string, orderId: string) {
  for (const status of ['paid', 'processing', 'shipped', 'delivered']) {
    const res = await owner.request.patch(`/api/merchant/orders/${orderId}/status`, {
      headers: { 'x-store-id': storeId },
      data: { status },
    });
    expect(res.ok(), `status ${status} failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  }
}

async function createSettlement(
  owner: BrowserContext,
  storeId: string,
  file: Buffer,
  filename = CSV_NAME,
  courierName = 'E2E Express',
  mapping: Record<string, string> = MAPPING,
) {
  const form: Record<string, unknown> = {
    file: { name: filename, mimeType: 'text/csv', buffer: file },
    courierName,
  };
  for (const [key, value] of Object.entries(mapping)) form[key] = value;
  return owner.request.post('/api/merchant/cod-settlements', {
    headers: { 'x-store-id': storeId },
    multipart: form,
  });
}

async function previewFile(owner: BrowserContext, storeId: string, file: Buffer, filename: string) {
  return owner.request.post('/api/merchant/cod-settlements/preview', {
    headers: { 'x-store-id': storeId },
    multipart: { file: { name: filename, mimeType: 'text/csv', buffer: file } },
  });
}

async function detail(owner: BrowserContext, storeId: string, settlementId: string) {
  const res = await owner.request.get(`/api/merchant/cod-settlements/${settlementId}`, {
    headers: { 'x-store-id': storeId },
  });
  expect(res.ok(), `detail failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()) as SettlementDetail;
}

async function confirm(
  owner: BrowserContext,
  storeId: string,
  settlementId: string,
  includeMismatches = false,
) {
  const res = await owner.request.post(`/api/merchant/cod-settlements/${settlementId}/confirm`, {
    headers: { 'x-store-id': storeId },
    data: { includeMismatches },
  });
  return res;
}

async function voidSettlement(
  context: BrowserContext,
  storeId: string,
  settlementId: string,
  reason?: string,
) {
  return context.request.post(`/api/merchant/cod-settlements/${settlementId}/void`, {
    headers: { 'x-store-id': storeId },
    data: reason === undefined ? {} : { reason },
  });
}

async function summary(context: BrowserContext, storeId: string) {
  const res = await context.request.get('/api/merchant/cod-settlements/summary', {
    headers: { 'x-store-id': storeId },
  });
  expect(res.ok(), `summary failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()) as {
    unsettledCodCount: number;
    unsettledCodTotal: string;
    deliveredCodCount: number;
  };
}

let owner: BrowserContext;
let sahara: BrowserContext;
let storeId: string;
let saharaStoreId: string;
let shippingMethodId: string;
let product: { id: string; slug: string };
let orders: Record<string, MerchantOrder> = {};
let settlementIds: string[] = [];
let reconfirmedSettlementId: string;

test.beforeAll(async ({ browser }) => {
  owner = await browser.newContext();
  await authenticate(owner);
  storeId = await auraStoreId(owner.request);

  const config = (await (await owner.request.get('/api/storefront/aura')).json()) as {
    shippingMethods: { id: string }[];
  };
  shippingMethodId = config.shippingMethods[0]!.id;

  const create = await owner.request.post('/api/merchant/products', {
    headers: { 'x-store-id': storeId },
    data: {
      nameAr: 'منتج اختبار تسوية COD',
      nameEn: 'COD settlement E2E product',
      price: PRODUCT_PRICE,
      stock: 200,
      status: 'active',
    },
  });
  expect(create.ok(), `create product failed: ${create.status()} ${await create.text()}`).toBeTruthy();
  product = ((await create.json()) as { product: { id: string; slug: string } }).product;

  const make = async (paymentMethod: 'cod' | 'card', qty: number, phoneLocal: string, card?: {
    number: string;
    expiry: string;
    cvc: string;
  }) => createOrder(owner, storeId, shippingMethodId, product.id, paymentMethod, qty, phoneLocal, card);

  orders.A = await make('cod', 1, phone(2001));
  orders.B = await make('cod', 1, phone(2002));
  orders.D = await make('cod', 1, phone(2003));
  orders.E = await make('cod', 1, phone(2004));
  orders.G = await make('cod', 1, phone(2006));
  orders.H = await make('cod', 1, phone(2007));
  orders.I = await make('cod', 1, phone(2008));
  orders.J = await make('cod', 1, phone(2009));
  orders.K = await make('cod', 1, phone(2010));
  orders.L = await make('cod', 1, phone(2011));
  orders.F = await make('card', 1, phone(2005), {
    number: '4242424242424242',
    expiry: '12/30',
    cvc: '123',
  });

  for (const key of ['A', 'B', 'D', 'G', 'H', 'I', 'J', 'K', 'L']) {
    await markDelivered(owner, storeId, orders[key]!.id);
  }

  sahara = await browser.newContext();
  await loginEmail(sahara, 'owner@sahara.dev', 'Merchant@1234');
  const me = (await (await sahara.request.get('/api/auth/me')).json()) as {
    user: { stores: { id: string; slug: string }[] };
  };
  saharaStoreId = me.user.stores.find((store) => store.slug === 'sahara')!.id;
});

test.afterAll(async () => {
  if (!storeId) {
    await owner.close().catch(() => {});
    await sahara?.close().catch(() => {});
    return;
  }
  const cleanup = [
    `DELETE FROM store_members WHERE store_id = '${storeId}' AND user_id IN (SELECT id FROM users WHERE email LIKE 'e2e-cod-staff-%@example.com');`,
    `DELETE FROM users WHERE email LIKE 'e2e-cod-staff-%@example.com';`,
    `DELETE FROM cod_settlements WHERE store_id = '${storeId}' AND created_by = 'owner@aura.dev' AND file_name LIKE 'e2e-cod-%';`,
    `DELETE FROM orders WHERE store_id = '${storeId}' AND (email LIKE 'e2e-cod-%@example.com' OR phone IN (${Object.values(orders)
      .map((order) => `'${canonical(order.phone)}'`)
      .join(',')}));`,
  ].join(' ');
  try {
    execFileSync(
      'docker',
      ['exec', 'dukkan-postgres', 'psql', '-U', 'dukkan', '-d', 'dukkan', '-v', 'ON_ERROR_STOP=1', '-c', cleanup],
      { stdio: 'inherit' },
    );
  } catch {
    // Best-effort cleanup: failures must not mask test results.
  }
  if (product && storeId) {
    await owner.request.delete(`/api/merchant/products/${product.id}`, {
      headers: { 'x-store-id': storeId },
    }).catch(() => {});
  }
  await owner.close().catch(() => {});
  await sahara?.close().catch(() => {});
});

test('CSV preview returns columns and rows without creating a settlement', async () => {
  const file = csvFor(orders, [{ order: orders.A }]);
  const res = await previewFile(owner, storeId, file, 'preview.csv');
  expect(res.ok(), `preview failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  const body = (await res.json()) as {
    rowCount: number;
    columns: string[];
    rows: string[][];
  };
  expect(body.rowCount).toBe(1);
  expect(body.columns).toEqual(['order_number', 'tracking_code', 'phone', 'amount', 'delivery_fee', 'status']);
  expect(body.rows[0]![0]).toBe(String(orders.A!.number));
});

test('create and confirm a draft, excluding amount mismatches by default', async () => {
  const before = (await (
    await owner.request.get('/api/merchant/cod-settlements/summary', { headers: { 'x-store-id': storeId } })
  ).json()) as { unsettledCodCount: number; unsettledCodTotal: string };

  const file = csvFor(orders, [
    { order: orders.A },
    { order: orders.B, amount: Number(orders.B.total) + 1000 },
    { number: '999999999', amount: 1000 },
    { order: orders.D },
    { order: orders.D },
    { order: orders.E },
    { order: orders.F },
  ]);
  const created = await createSettlement(owner, storeId, file, 'e2e-cod-1.csv');
  expect(created.ok(), `create failed: ${created.status()} ${await created.text()}`).toBeTruthy();
  const draft = (await created.json()) as {
    settlement: { id: string; status: string; totals: Record<string, number | string> };
    lines: SettlementLine[];
    totals: Record<string, number | string>;
  };
  expect(draft.settlement.status).toBe('draft');
  expect(draft.totals.rowCount).toBe(7);
  expect(draft.totals.matched).toBe(1);
  expect(draft.totals.amountMismatch).toBe(1);
  expect(draft.totals.notFound).toBe(3);
  expect(draft.totals.duplicate).toBe(2);

  const byReference = new Map(draft.lines.map((line) => [line.reference, line]));
  expect(byReference.get(String(orders.A!.number))?.matchStatus).toBe('matched');
  expect(byReference.get(String(orders.B!.number))?.matchStatus).toBe('amount_mismatch');
  expect(byReference.get('999999999')?.matchStatus).toBe('not_found');
  expect(byReference.get(String(orders.D!.number))?.matchStatus).toBe('duplicate');
  expect(byReference.get(String(orders.E!.number))?.matchStatus).toBe('not_found');
  expect(byReference.get(String(orders.F!.number))?.matchStatus).toBe('not_found');

  const res = await confirm(owner, storeId, draft.settlement.id, false);
  expect(res.ok(), `confirm failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  const confirmed = (await res.json()) as {
    confirmed: { matched: number; amountMismatch: number; orderCount: number };
    settlement: { status: string };
  };
  expect(confirmed.settlement.status).toBe('confirmed');
  expect(confirmed.confirmed).toEqual({ matched: 1, amountMismatch: 0, orderCount: 1 });
  settlementIds.push(draft.settlement.id);

  const after = (await (
    await owner.request.get('/api/merchant/cod-settlements/summary', { headers: { 'x-store-id': storeId } })
  ).json()) as { unsettledCodCount: number; unsettledCodTotal: string };

  expect(after.unsettledCodCount).toBe(before.unsettledCodCount - 1);
  expect(minor(after.unsettledCodTotal)).toBe(minor(before.unsettledCodTotal) - minor(orders.A!.total));

  const orderA = (await (
    await owner.request.get(`/api/merchant/orders/${orders.A!.id}`, { headers: { 'x-store-id': storeId } })
  ).json()) as { order: MerchantOrder };
  expect(orderA.order.codSettledAt).not.toBeNull();
  expect(orderA.order.codSettlementId).toBe(draft.settlement.id);

  const orderB = (await (
    await owner.request.get(`/api/merchant/orders/${orders.B!.id}`, { headers: { 'x-store-id': storeId } })
  ).json()) as { order: MerchantOrder };
  expect(orderB.order.codSettledAt).toBeNull();

  const replay = await createSettlement(owner, storeId, file, 'e2e-cod-1.csv');
  expect(replay.status()).toBe(409);
  expect(((await replay.json()) as { message: string }).message).toBe('FILE_ALREADY_SETTLED');
});

test('confirm can include amount mismatches when explicitly opted in', async () => {
  const file = csvFor(orders, [
    { order: orders.B, amount: Number(orders.B.total) + 1000 },
    { order: orders.G },
  ]);
  const created = await createSettlement(owner, storeId, file, 'e2e-cod-2.csv');
  expect(created.ok(), `create failed: ${created.status()} ${await created.text()}`).toBeTruthy();
  const draft = (await created.json()) as { settlement: { id: string }; totals: Record<string, number | string> };
  expect(draft.totals.matched).toBe(1);
  expect(draft.totals.amountMismatch).toBe(1);

  const res = await confirm(owner, storeId, draft.settlement.id, true);
  expect(res.ok(), `confirm failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  const confirmed = (await res.json()) as {
    confirmed: { matched: number; amountMismatch: number; orderCount: number };
  };
  expect(confirmed.confirmed).toEqual({ matched: 1, amountMismatch: 1, orderCount: 2 });
  settlementIds.push(draft.settlement.id);

  for (const key of ['B', 'G']) {
    const order = (await (
      await owner.request.get(`/api/merchant/orders/${orders[key]!.id}`, { headers: { 'x-store-id': storeId } })
    ).json()) as { order: MerchantOrder };
    expect(order.order.codSettlementId).toBe(draft.settlement.id);
  }
});

test('already settled orders are not re-settled', async () => {
  const file = csvFor(orders, [{ order: orders.A }, { order: orders.H }]);
  const created = await createSettlement(owner, storeId, file, 'e2e-cod-3.csv');
  expect(created.ok(), `create failed: ${created.status()} ${await created.text()}`).toBeTruthy();
  const draft = (await created.json()) as { settlement: { id: string }; lines: SettlementLine[] };
  const aLine = draft.lines.find((line) => line.reference === String(orders.A!.number));
  expect(aLine?.matchStatus).toBe('already_settled');
  expect(aLine?.orderId).toBe(orders.A!.id);

  const res = await confirm(owner, storeId, draft.settlement.id, false);
  expect(res.ok(), `confirm failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  const confirmed = (await res.json()) as { confirmed: { orderCount: number } };
  expect(confirmed.confirmed.orderCount).toBe(1);
  settlementIds.push(draft.settlement.id);

  const orderA = (await (
    await owner.request.get(`/api/merchant/orders/${orders.A!.id}`, { headers: { 'x-store-id': storeId } })
  ).json()) as { order: MerchantOrder };
  expect(orderA.order.codSettlementId).toBe(settlementIds[0]);
});

test('export works for confirmed settlements and drafts can be deleted', async () => {
  const draftFile = csvFor(orders, [{ order: orders.I }]);
  const created = await createSettlement(owner, storeId, draftFile, 'e2e-cod-4.csv');
  expect(created.ok(), `create failed: ${created.status()} ${await created.text()}`).toBeTruthy();
  const draft = (await created.json()) as { settlement: { id: string } };
  const draftDetail = await detail(owner, storeId, draft.settlement.id);
  expect(draftDetail.settlement.status).toBe('draft');
  expect(draftDetail.lines).toHaveLength(1);

  const exportRes = await owner.request.get(`/api/merchant/cod-settlements/${draft.settlement.id}/export`, {
    headers: { 'x-store-id': storeId },
  });
  expect(exportRes.ok(), `export failed: ${exportRes.status()} ${await exportRes.text()}`).toBeTruthy();
  expect(exportRes.headers()['content-type']).toContain('text/csv');
  const csvText = await exportRes.text();
  expect(csvText.startsWith('\uFEFF')).toBeTruthy();
  expect(csvText).toContain('E2E Express');
  expect(csvText).toContain('e2e-cod-4.csv');
  expect(csvText).toContain(String(orders.I!.number));

  const deleted = await owner.request.delete(`/api/merchant/cod-settlements/${draft.settlement.id}`, {
    headers: { 'x-store-id': storeId },
  });
  expect(deleted.ok(), `delete draft failed: ${deleted.status()} ${await deleted.text()}`).toBeTruthy();
  expect(((await deleted.json()) as { deleted: boolean }).deleted).toBe(true);
  const gone = await owner.request.get(`/api/merchant/cod-settlements/${draft.settlement.id}`, {
    headers: { 'x-store-id': storeId },
  });
  expect(gone.status()).toBe(404);

  const confirmedFile = csvFor(orders, [{ order: orders.K }]);
  const confirmedCreated = await createSettlement(owner, storeId, confirmedFile, 'e2e-cod-5.csv');
  expect(confirmedCreated.ok(), `create failed: ${confirmedCreated.status()} ${await confirmedCreated.text()}`).toBeTruthy();
  const confirmedDraft = (await confirmedCreated.json()) as { settlement: { id: string } };
  const firstConfirm = await confirm(owner, storeId, confirmedDraft.settlement.id);
  expect(firstConfirm.ok(), `confirm failed: ${firstConfirm.status()} ${await firstConfirm.text()}`).toBeTruthy();
  settlementIds.push(confirmedDraft.settlement.id);

  const secondConfirm = await confirm(owner, storeId, confirmedDraft.settlement.id);
  expect(secondConfirm.status()).toBe(409);
  expect(((await secondConfirm.json()) as { message: string }).message).toBe('SETTLEMENT_NOT_DRAFT');

  const deleteConfirmed = await owner.request.delete(`/api/merchant/cod-settlements/${confirmedDraft.settlement.id}`, {
    headers: { 'x-store-id': storeId },
  });
  expect(deleteConfirmed.status()).toBe(409);
  expect(((await deleteConfirmed.json()) as { message: string }).message).toBe('SETTLEMENT_NOT_DRAFT');

  const orderK = (await (
    await owner.request.get(`/api/merchant/orders/${orders.K!.id}`, { headers: { 'x-store-id': storeId } })
  ).json()) as { order: MerchantOrder };
  expect(orderK.order.codSettlementId).toBe(confirmedDraft.settlement.id);
});

test('settlements are store scoped', async () => {
  const file = csvFor(orders, [{ order: orders.J }]);
  const created = await createSettlement(owner, storeId, file, 'e2e-cod-6.csv');
  expect(created.ok(), `create failed: ${created.status()} ${await created.text()}`).toBeTruthy();
  const draft = (await created.json()) as { settlement: { id: string } };

  const saharaDetail = await sahara.request.get(`/api/merchant/cod-settlements/${draft.settlement.id}`, {
    headers: { 'x-store-id': saharaStoreId },
  });
  expect(saharaDetail.status()).toBe(404);
  expect(((await saharaDetail.json()) as { message: string }).message).toBe('SETTLEMENT_NOT_FOUND');

  const saharaConfirm = await sahara.request.post(`/api/merchant/cod-settlements/${draft.settlement.id}/confirm`, {
    headers: { 'x-store-id': saharaStoreId },
    data: { includeMismatches: false },
  });
  expect(saharaConfirm.status()).toBe(409);
  expect(((await saharaConfirm.json()) as { message: string }).message).toBe('SETTLEMENT_NOT_DRAFT');

  const saharaDelete = await sahara.request.delete(`/api/merchant/cod-settlements/${draft.settlement.id}`, {
    headers: { 'x-store-id': saharaStoreId },
  });
  expect(saharaDelete.status()).toBe(409);
  expect(((await saharaDelete.json()) as { message: string }).message).toBe('SETTLEMENT_NOT_DRAFT');

  const deleted = await owner.request.delete(`/api/merchant/cod-settlements/${draft.settlement.id}`, {
    headers: { 'x-store-id': storeId },
  });
  expect(deleted.ok(), `delete draft failed: ${deleted.status()} ${await deleted.text()}`).toBeTruthy();
});

test('rejects fake extensions, corrupt xlsx and oversized files', async () => {
  const wrongType = await previewFile(owner, storeId, Buffer.from('order_number,amount\n1,1000\n'), 'note.txt');
  expect(wrongType.status()).toBe(400);
  expect(((await wrongType.json()) as { message: string }).message).toBe('INVALID_FILE_TYPE');

  const fakeXlsx = await previewFile(
    owner,
    storeId,
    Buffer.from('PK\x03\x04this is not a real workbook'),
    'fake.xlsx',
  );
  expect(fakeXlsx.status()).toBe(400);
  expect(((await fakeXlsx.json()) as { message: string }).message).toBe('INVALID_FILE');

  const tooManyRows = csv(
    Array.from({ length: 5001 }, (_, index) => ({
      order_number: String(index + 1),
      amount: 1000,
    })),
  );
  const manyRows = await previewFile(owner, storeId, tooManyRows, 'too-many.csv');
  expect(manyRows.status()).toBe(400);
  expect(((await manyRows.json()) as { message: string }).message).toBe('TOO_MANY_ROWS');

  const oversized = Buffer.from(
    `order_number,amount\n${Array.from({ length: 700000 }, (_, index) => `${index},1000`).join('\n')}\n`,
  );
  expect(oversized.length).toBeGreaterThan(5 * 1024 * 1024);
  const large = await previewFile(owner, storeId, oversized, 'oversized.csv');
  expect(large.status()).toBeGreaterThanOrEqual(400);
  expect(large.status()).toBeLessThan(500);
});

test('dashboard upload, mapping, review and confirmation flow works', async ({ page }) => {
  const file = csvFor(orders, [{ order: orders.L }]);
  await loginAsOwner(page);
  await page.goto('/en/dashboard/cod-settlement?store=aura');
  await expect(page.getByRole('heading', { name: 'COD settlements' })).toBeVisible({ timeout: 15_000 });

  await page.setInputFiles('input[type=file]', {
    name: 'e2e-cod-ui.csv',
    mimeType: 'text/csv',
    buffer: file,
  });
  await page.getByPlaceholder('e.g. Express delivery').fill('UI Express');
  await page.getByRole('button', { name: 'Preview file' }).click();
  await expect(page.getByRole('heading', { name: 'Map columns' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Create draft' })).toBeEnabled();
  await page.getByRole('button', { name: 'Create draft' }).click();

  await expect(page.getByRole('heading', { name: 'Review settlement' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Matched', { exact: true }).first()).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: 'Confirm settlement' }).click();
  await expect(page.getByText('Settlement confirmed. Orders are marked as COD settled.')).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByText('Settled (merchant received)', { exact: true }).first()).toBeVisible({
    timeout: 15_000,
  });

  const list = (await (
    await owner.request.get('/api/merchant/cod-settlements', { headers: { 'x-store-id': storeId } })
  ).json()) as { items: Array<{ id: string; fileName: string; status: string }> };
  const uiSettlement = list.items.find((item) => item.fileName === 'e2e-cod-ui.csv');
  expect(uiSettlement?.status).toBe('confirmed');
  expect(uiSettlement).toBeTruthy();

  const orderL = (await (
    await owner.request.get(`/api/merchant/orders/${orders.L!.id}`, { headers: { 'x-store-id': storeId } })
  ).json()) as { order: MerchantOrder };
  expect(orderL.order.codSettlementId).toBe(uiSettlement!.id);
});

test('voiding a confirmed settlement unsettles orders and allows re-uploading the same file', async () => {
  const m = await createOrder(owner, storeId, shippingMethodId, product.id, 'cod', 1, phone(2101));
  const n = await createOrder(owner, storeId, shippingMethodId, product.id, 'cod', 1, phone(2102));
  await markDelivered(owner, storeId, m.id);
  await markDelivered(owner, storeId, n.id);
  const beforeConfirm = await summary(owner, storeId);

  const file = csvFor({ M: m, N: n }, [{ order: m }, { order: n }]);
  const created = await createSettlement(owner, storeId, file, 'e2e-cod-void.csv');
  expect(created.ok(), `create failed: ${created.status()} ${await created.text()}`).toBeTruthy();
  const draft = (await created.json()) as { settlement: { id: string } };

  const confirmed = await confirm(owner, storeId, draft.settlement.id);
  expect(confirmed.ok(), `confirm failed: ${confirmed.status()} ${await confirmed.text()}`).toBeTruthy();
  const afterConfirm = await summary(owner, storeId);
  expect(afterConfirm.unsettledCodCount).toBe(beforeConfirm.unsettledCodCount - 2);

  const missingReason = await voidSettlement(owner, storeId, draft.settlement.id);
  expect(missingReason.status()).toBe(400);
  const blankReason = await voidSettlement(owner, storeId, draft.settlement.id, '   ');
  expect(blankReason.status()).toBe(400);

  const voided = await voidSettlement(owner, storeId, draft.settlement.id, 'Courier file was wrong');
  expect(voided.ok(), `void failed: ${voided.status()} ${await voided.text()}`).toBeTruthy();
  const voidedBody = (await voided.json()) as {
    settlement: {
      status: string;
      voidedAt: string | null;
      voidedBy: string | null;
      voidReason: string | null;
    };
    ordersReturned: number;
  };
  expect(voidedBody.ordersReturned).toBe(2);
  expect(voidedBody.settlement).toMatchObject({
    status: 'voided',
    voidedBy: 'owner@aura.dev',
    voidReason: 'Courier file was wrong',
  });
  expect(voidedBody.settlement.voidedAt).not.toBeNull();

  for (const order of [m, n]) {
    const res = await owner.request.get(`/api/merchant/orders/${order.id}`, {
      headers: { 'x-store-id': storeId },
    });
    const body = (await res.json()) as { order: MerchantOrder };
    expect(body.order.codSettledAt).toBeNull();
    expect(body.order.codSettlementId).toBeNull();
  }

  const afterVoid = await summary(owner, storeId);
  expect(afterVoid.unsettledCodCount).toBe(beforeConfirm.unsettledCodCount);
  expect(minor(afterVoid.unsettledCodTotal)).toBe(minor(beforeConfirm.unsettledCodTotal));

  const secondVoid = await voidSettlement(owner, storeId, draft.settlement.id, 'again');
  expect(secondVoid.status()).toBe(409);
  expect(((await secondVoid.json()) as { message: string }).message).toBe('SETTLEMENT_NOT_CONFIRMED');

  const replay = await createSettlement(owner, storeId, file, 'e2e-cod-void.csv');
  expect(replay.ok(), `re-upload failed: ${replay.status()} ${await replay.text()}`).toBeTruthy();
  const replayDraft = (await replay.json()) as { settlement: { id: string } };
  const reconfirm = await confirm(owner, storeId, replayDraft.settlement.id);
  expect(reconfirm.ok(), `re-confirm failed: ${reconfirm.status()} ${await reconfirm.text()}`).toBeTruthy();
  reconfirmedSettlementId = replayDraft.settlement.id;
});

test('voiding is store scoped', async () => {
  const res = await voidSettlement(sahara, saharaStoreId, reconfirmedSettlementId, 'other store');
  expect(res.status()).toBe(409);
  expect(((await res.json()) as { message: string }).message).toBe('SETTLEMENT_NOT_CONFIRMED');

  const detailRes = await owner.request.get(`/api/merchant/cod-settlements/${reconfirmedSettlementId}`, {
    headers: { 'x-store-id': storeId },
  });
  const body = (await detailRes.json()) as SettlementDetail;
  expect(body.settlement.status).toBe('confirmed');
});

test('staff cannot confirm, delete or void settlements', async ({ browser }) => {
  const staffOrder = await createOrder(owner, storeId, shippingMethodId, product.id, 'cod', 1, phone(2103));
  await markDelivered(owner, storeId, staffOrder.id);
  const created = await createSettlement(
    owner,
    storeId,
    csvFor({ S: staffOrder }, [{ order: staffOrder }]),
    'e2e-cod-staff.csv',
  );
  expect(created.ok(), `create failed: ${created.status()} ${await created.text()}`).toBeTruthy();
  const draft = (await created.json()) as { settlement: { id: string } };

  const email = `e2e-cod-staff-${Date.now()}@example.com`;
  const password = 'Staff@12345';
  const invite = await owner.request.post('/api/merchant/staff', {
    headers: { 'x-store-id': storeId },
    data: { name: 'E2E COD Staff', email, password, role: 'merchant_staff' },
  });
  expect(invite.ok(), `invite failed: ${invite.status()} ${await invite.text()}`).toBeTruthy();
  const { member } = (await invite.json()) as { member: { id: string } };

  const staff = await browser.newContext();
  try {
    await loginEmail(staff, email, password);
    const headers = { 'x-store-id': storeId };

    const confirmRes = await staff.request.post(
      `/api/merchant/cod-settlements/${draft.settlement.id}/confirm`,
      { headers, data: { includeMismatches: false } },
    );
    expect(confirmRes.status()).toBe(403);
    expect(((await confirmRes.json()) as { message: string }).message).toBe('OWNER_ONLY');

    const deleteRes = await staff.request.delete(`/api/merchant/cod-settlements/${draft.settlement.id}`, {
      headers,
    });
    expect(deleteRes.status()).toBe(403);

    const voidRes = await voidSettlement(staff, storeId, reconfirmedSettlementId, 'staff attempt');
    expect(voidRes.status()).toBe(403);

    const listRes = await staff.request.get('/api/merchant/cod-settlements', { headers });
    expect(listRes.ok()).toBeTruthy();

    const staffPage = await staff.newPage();
    await staffPage.goto('/en/dashboard/cod-settlement?store=aura');
    await expect(staffPage.getByRole('heading', { name: 'COD settlements' })).toBeVisible({
      timeout: 15_000,
    });
    await expect(staffPage.getByRole('button', { name: 'Delete' })).toHaveCount(0);
    await staffPage.goto(`/en/dashboard/cod-settlement/${reconfirmedSettlementId}?store=aura`);
    await expect(staffPage.getByRole('heading', { name: 'Settlement details' })).toBeVisible({
      timeout: 15_000,
    });
    await expect(staffPage.getByRole('button', { name: 'Void settlement' })).toHaveCount(0);
  } finally {
    await staff.close();
  }

  const ownerDelete = await owner.request.delete(`/api/merchant/cod-settlements/${draft.settlement.id}`, {
    headers: { 'x-store-id': storeId },
  });
  expect(ownerDelete.ok(), `owner delete failed: ${ownerDelete.status()} ${await ownerDelete.text()}`).toBeTruthy();
  const removeStaff = await owner.request.delete(`/api/merchant/staff/${member.id}`, {
    headers: { 'x-store-id': storeId },
  });
  expect(removeStaff.ok(), `staff removal failed: ${removeStaff.status()} ${await removeStaff.text()}`).toBeTruthy();
});