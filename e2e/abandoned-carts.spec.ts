import { execFileSync } from 'node:child_process';
import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { authenticate, auraStoreId } from './appearance';

const PRODUCT_PRICE = 25000;
const phone = (n: number) => `0771${String(n).padStart(7, '0')}`;
const canonical = (local: string) => `964${local.slice(1)}`;

let owner: BrowserContext;
let storeId: string;
let product: { id: string; slug: string };
let activePhone: string | null = null;

async function loginEmail(context: BrowserContext, email: string, password: string) {
  const res = await context.request.post('/api/auth/login', { data: { email, password } });
  expect(res.ok(), `login failed for ${email}: ${res.status()} ${await res.text()}`).toBeTruthy();
  await context.addCookies(await context.cookies());
}

async function rowsForPhone(phoneLocal: string) {
  const res = await owner.request.get('/api/merchant/abandoned-carts', {
    headers: { 'x-store-id': storeId },
    params: { q: canonical(phoneLocal) },
  });
  expect(res.ok(), `merchant list failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  const body = (await res.json()) as { items: any[]; meta: { total: number } };
  return body.items as any[];
}

async function cleanupPhone(phoneLocal: string) {
  for (const row of await rowsForPhone(phoneLocal)) {
    await owner.request.delete(`/api/merchant/abandoned-carts/${row.id}`, {
      headers: { 'x-store-id': storeId },
    });
  }
}

interface ContactResponse {
  href: string;
  message: string;
  link: string;
  contactedAt?: string;
  recoveryExpiresAt?: string;
}

async function contactRow(rowId: string): Promise<ContactResponse> {
  const res = await owner.request.post(`/api/merchant/abandoned-carts/${rowId}/contact`, {
    headers: { 'x-store-id': storeId },
  });
  expect(res.ok(), `contact failed: ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()) as ContactResponse;
}

async function clickContact(page: Page, button: Locator): Promise<ContactResponse> {
  const [response, popup] = await Promise.all([
    page.waitForResponse(
      (res) => res.url().includes('/contact') && res.request().method() === 'POST',
    ),
    page.waitForEvent('popup'),
    button.click(),
  ]);
  await popup.close();
  expect(response.ok(), `contact failed: ${response.status()} ${await response.text()}`).toBeTruthy();
  return (await response.json()) as ContactResponse;
}

function expireCart(phoneLocal: string) {
  const phone = canonical(phoneLocal);
  execFileSync(
    'docker',
    [
      'exec', 'dukkan-postgres', 'psql', '-U', 'dukkan', '-d', 'dukkan',
      '-v', 'ON_ERROR_STOP=1', '-c',
      `UPDATE abandoned_carts SET recovery_expires_at = now() - interval '1 day' WHERE customer_phone = '${phone}' AND recovery_token_hash IS NOT NULL;`,
    ],
    { stdio: 'inherit' },
  );
}

test.beforeAll(async ({ browser }) => {
  owner = await browser.newContext();
  await authenticate(owner);
  storeId = await auraStoreId(owner.request);
  const create = await owner.request.post('/api/merchant/products', {
    headers: { 'x-store-id': storeId },
    data: {
      nameAr: 'منتج اختبار السلات المتروكة',
      nameEn: 'Abandoned cart test product',
      price: PRODUCT_PRICE,
      stock: 50,
      status: 'active',
    },
  });
  expect(create.ok(), `create product failed: ${create.status()} ${await create.text()}`).toBeTruthy();
  const created = (await create.json()) as { product: { id: string; slug: string } };
  product = created.product;
});

test.afterAll(async () => {
  await owner.request.delete(`/api/merchant/products/${product.id}`, {
    headers: { 'x-store-id': storeId },
  });
  await owner.close();
});

test.afterEach(async () => {
  if (activePhone) await cleanupPhone(activePhone);
  activePhone = null;
});

test('customer captures the cart when entering their phone in checkout', async ({ page }) => {
  activePhone = phone(1001);
  await cleanupPhone(activePhone);

  await page.goto(`/ar/s/aura/p/${product.slug}?preview=1&theme=journal`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const add = page.getByRole('button', { name: 'أضف إلى السلة' }).first();
  await expect(add).toBeEnabled();
  const addRes = page.waitForResponse(
    (res) => res.url().includes('/cart/items') && res.request().method() === 'POST',
  );
  await add.click();
  expect((await addRes).status()).toBe(201);

  await page.goto('/ar/s/aura/checkout');
  const phoneInput = page.locator('input[dir="ltr"]').first();
  await expect(phoneInput).toBeVisible();
  await phoneInput.fill(activePhone);
  await phoneInput.blur();

  await expect.poll(async () => (await rowsForPhone(activePhone!)).length, { timeout: 10_000 }).toBe(1);
  const rows = await rowsForPhone(activePhone!);
  expect(rows[0].status).toBe('open');
  expect(rows[0].subtotal).toBe(PRODUCT_PRICE);
  expect(rows[0].items[0].productId).toBe(product.id);
  expect(rows[0].items[0].qty).toBe(1);
});

test('recovery link repopulates the customer cart', async ({ page }) => {
  activePhone = phone(1002);
  await cleanupPhone(activePhone);
  const capture = await page.request.post('/api/storefront/aura/cart/capture', {
    data: {
      storeSlug: 'aura',
      phone: activePhone,
      name: 'Recovery Customer',
      items: [{ productId: product.id, qty: 2 }],
    },
  });
  expect(capture.ok(), `capture failed: ${capture.status()} ${await capture.text()}`).toBeTruthy();

  const rows = await rowsForPhone(activePhone);
  expect(rows).toHaveLength(1);

  const contact = await contactRow(rows[0]!.id);
  await page.goto(contact.link);
  await expect(page).toHaveURL(/\/ar\/s\/aura\/cart$/, { timeout: 10_000 });
  await expect(page.getByText('منتج اختبار السلات المتروكة')).toBeVisible({ timeout: 10_000 });
  const cart = (await (await page.request.get('/api/storefront/aura/cart')).json()) as {
    items: { productId: string; qty: number }[];
  };
  expect(cart.items).toHaveLength(1);
  expect(cart.items[0].productId).toBe(product.id);
  expect(cart.items[0].qty).toBe(2);
});

test('completing an order converts the abandoned cart to ordered', async ({ page }) => {
  activePhone = phone(1003);
  await cleanupPhone(activePhone);

  const add = await page.request.post('/api/storefront/aura/cart/items', {
    data: { productId: product.id, qty: 1 },
  });
  expect(add.ok(), `add to cart failed: ${add.status()} ${await add.text()}`).toBeTruthy();

  const capture = await page.request.post('/api/storefront/aura/cart/capture', {
    data: {
      storeSlug: 'aura',
      phone: activePhone,
      items: [{ productId: product.id, qty: 1 }],
    },
  });
  expect(capture.ok(), `capture failed: ${capture.status()} ${await capture.text()}`).toBeTruthy();

  const config = (await (await page.request.get('/api/storefront/aura')).json()) as {
    shippingMethods: { id: string }[];
  };
  const checkout = await page.request.post('/api/storefront/aura/checkout', {
    data: {
      email: `abandoned-${Date.now()}@example.com`,
      name: 'Order Customer',
      phone: activePhone,
      city: 'Baghdad',
      street: 'Test Street 1',
      shippingMethodId: config.shippingMethods[0]!.id,
      paymentMethod: 'cod',
    },
  });
  expect(checkout.ok(), `checkout failed: ${checkout.status()} ${await checkout.text()}`).toBeTruthy();
  const order = (await checkout.json()) as { orderId: string };

  await expect.poll(async () => (await rowsForPhone(activePhone!))[0]?.status, { timeout: 10_000 }).toBe('ordered');
  const rows = await rowsForPhone(activePhone!);
  expect(rows[0].orderId).toBe(order.orderId);
});

test('invalid recovery token shows a friendly page', async ({ page }) => {
  const res = await page.goto(`/ar/s/aura/cart/recover/${'0'.repeat(43)}`);
  expect(res?.status()).toBe(200);
  await expect(page.getByText('رابط الاستعادة غير موجود')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('link', { name: /متابعة التصفح|Continue browsing/i }).first()).toBeVisible();
});

test('stores are isolated: another merchant cannot see or dismiss the cart', async ({ browser }) => {
  activePhone = phone(1005);
  await cleanupPhone(activePhone);

  const capture = await owner.request.post('/api/storefront/aura/cart/capture', {
    data: {
      storeSlug: 'aura',
      phone: activePhone,
      items: [{ productId: product.id, qty: 1 }],
    },
  });
  expect(capture.ok()).toBeTruthy();
  const auraRows = await rowsForPhone(activePhone);
  expect(auraRows).toHaveLength(1);

  const sahara = await browser.newContext();
  await loginEmail(sahara, 'owner@sahara.dev', 'Merchant@1234');
  const me = (await (await sahara.request.get('/api/auth/me')).json()) as {
    user: { stores: { id: string; slug: string }[] };
  };
  const saharaStore = me.user.stores.find((s) => s.slug === 'sahara')!;
  const saharaList = await sahara.request.get('/api/merchant/abandoned-carts', {
    headers: { 'x-store-id': saharaStore.id },
  });
  expect(saharaList.ok()).toBeTruthy();
  expect(((await saharaList.json()) as { items: any[] }).items).toHaveLength(0);

  const dismiss = await sahara.request.post(`/api/merchant/abandoned-carts/${auraRows[0].id}/dismiss`, {
    headers: { 'x-store-id': saharaStore.id },
  });
  expect(dismiss.status()).toBe(404);

  const stillThere = await rowsForPhone(activePhone);
  expect(stillThere).toHaveLength(1);
  expect(stillThere[0].status).toBe('open');
  await sahara.close();
});

test('client-supplied prices are ignored', async ({ page }) => {
  activePhone = phone(1006);
  await cleanupPhone(activePhone);
  const capture = await page.request.post('/api/storefront/aura/cart/capture', {
    data: {
      storeSlug: 'aura',
      phone: activePhone,
      items: [{ productId: product.id, qty: 2, unitPrice: 1 }],
    },
  });
  expect(capture.ok()).toBeTruthy();
  const rows = await rowsForPhone(activePhone);
  expect(rows).toHaveLength(1);
  expect(rows[0].subtotal).toBe(PRODUCT_PRICE * 2);
  expect(rows[0].items[0].unitPrice).toBe(PRODUCT_PRICE);
});

test('merchant contact opens a working recovery link from the server response', async ({ browser }) => {
  activePhone = phone(1010);
  await cleanupPhone(activePhone);

  const capture = await owner.request.post('/api/storefront/aura/cart/capture', {
    data: {
      storeSlug: 'aura',
      phone: activePhone,
      name: 'Contact Customer',
      items: [{ productId: product.id, qty: 1 }],
    },
  });
  expect(capture.ok(), `capture failed: ${capture.status()} ${await capture.text()}`).toBeTruthy();
  const rows = await rowsForPhone(activePhone);
  expect(rows).toHaveLength(1);

  const context = await browser.newContext();
  try {
    await authenticate(context);
    const page = await context.newPage();
    await page.goto(`/en/dashboard/abandoned-carts?store=aura&q=${encodeURIComponent(canonical(activePhone))}`);

    const row = page.getByRole('row').filter({ hasText: canonical(activePhone) });
    const button = row.getByRole('button', { name: /Recover via WhatsApp/ });
    await expect(button).toBeEnabled();

    const contact = await clickContact(page, button);
    expect(contact.link).toContain('/cart/recover/');
    await page.goto(contact.link);
    await expect(page).toHaveURL(/\/cart$/, { timeout: 15_000 });

    const cart = (await (await page.request.get('/api/storefront/aura/cart')).json()) as {
      items: { productId: string; qty: number }[];
    };
    expect(cart.items.some((item) => item.productId === product.id && item.qty === 1)).toBe(true);
  } finally {
    await context.close();
  }
  await cleanupPhone(activePhone);
});

test('a second contact invalidates the previous recovery link', async ({ browser }) => {
  activePhone = phone(1011);
  await cleanupPhone(activePhone);

  const capture = await owner.request.post('/api/storefront/aura/cart/capture', {
    data: {
      storeSlug: 'aura',
      phone: activePhone,
      items: [{ productId: product.id, qty: 1 }],
    },
  });
  expect(capture.ok(), `capture failed: ${capture.status()} ${await capture.text()}`).toBeTruthy();
  const rows = await rowsForPhone(activePhone);
  expect(rows).toHaveLength(1);

  const context = await browser.newContext();
  try {
    await authenticate(context);
    const page = await context.newPage();
    await page.goto(`/en/dashboard/abandoned-carts?store=aura&q=${encodeURIComponent(canonical(activePhone))}`);

    const row = page.getByRole('row').filter({ hasText: canonical(activePhone) });
    const button = row.getByRole('button', { name: /Recover via WhatsApp/ });
    await expect(button).toBeEnabled();

    const contact1 = await clickContact(page, button);
    const href1 = contact1.link;

    await expect(button).toBeEnabled({ timeout: 15_000 });
    const contact2 = await clickContact(page, button);
    const href2 = contact2.link;

    await page.goto(href1);
    await expect(page.getByText(/رابط الاستعادة غير موجود|Recovery link not found/i)).toBeVisible({ timeout: 15_000 });

    await page.goto(href2);
    await expect(page).toHaveURL(/\/cart$/, { timeout: 15_000 });
    const cart = (await (await page.request.get('/api/storefront/aura/cart')).json()) as {
      items: { productId: string; qty: number }[];
    };
    expect(cart.items.some((item) => item.productId === product.id)).toBe(true);
  } finally {
    await context.close();
  }
  await cleanupPhone(activePhone);
});

test('an expired recovery link shows a friendly page', async ({ page }) => {
  activePhone = phone(1012);
  await cleanupPhone(activePhone);

  const capture = await owner.request.post('/api/storefront/aura/cart/capture', {
    data: {
      storeSlug: 'aura',
      phone: activePhone,
      items: [{ productId: product.id, qty: 1 }],
    },
  });
  expect(capture.ok(), `capture failed: ${capture.status()} ${await capture.text()}`).toBeTruthy();
  const rows = await rowsForPhone(activePhone);
  const contact = await contactRow(rows[0]!.id);
  expireCart(activePhone);

  const res = await page.goto(contact.link);
  expect(res?.status()).toBe(200);
  await expect(page.getByText(/رابط الاستعادة غير موجود|Recovery link not found/i)).toBeVisible({ timeout: 15_000 });
  await cleanupPhone(activePhone);
});

test('an ordered cart recovery link is rejected', async ({ page }) => {
  activePhone = phone(1013);
  await cleanupPhone(activePhone);

  const add = await page.request.post('/api/storefront/aura/cart/items', {
    data: { productId: product.id, qty: 1 },
  });
  expect(add.ok(), `add to cart failed: ${add.status()} ${await add.text()}`).toBeTruthy();

  const capture = await owner.request.post('/api/storefront/aura/cart/capture', {
    data: {
      storeSlug: 'aura',
      phone: activePhone,
      items: [{ productId: product.id, qty: 1 }],
    },
  });
  expect(capture.ok(), `capture failed: ${capture.status()} ${await capture.text()}`).toBeTruthy();
  const rows = await rowsForPhone(activePhone);
  expect(rows).toHaveLength(1);
  const contact = await contactRow(rows[0]!.id);

  const config = (await (await page.request.get('/api/storefront/aura')).json()) as {
    shippingMethods: { id: string }[];
  };
  const checkout = await page.request.post('/api/storefront/aura/checkout', {
    data: {
      email: `abandoned-ordered-${Date.now()}@example.com`,
      name: 'Ordered Customer',
      phone: activePhone,
      city: 'Baghdad',
      street: 'Test Street 1',
      shippingMethodId: config.shippingMethods[0]!.id,
      paymentMethod: 'cod',
    },
  });
  expect(checkout.ok(), `checkout failed: ${checkout.status()} ${await checkout.text()}`).toBeTruthy();

  await expect.poll(async () => (await rowsForPhone(activePhone))[0]?.status, { timeout: 10_000 }).toBe('ordered');
  await page.goto(contact.link);
  await expect(page.getByText(/هذه السلة استُخدمت من قبل|This cart was already used/i)).toBeVisible({ timeout: 15_000 });
  await cleanupPhone(activePhone);
});