import { expect, test, type APIRequestContext, type BrowserContext } from '@playwright/test';
import { authenticate, auraStoreId } from './appearance';

// Login is throttled to 10 requests/minute per IP. Run serially, reuse sessions,
// and wait out the window if other specs consumed the budget.
const RATE_LIMIT_WAIT_MS = 61_000;

async function login(request: APIRequestContext, email: string, password: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await request.post('/api/auth/login', { data: { email, password } });
    if (res.status() !== 429) return { res, body: await res.json().catch(() => ({})) };
    await new Promise((r) => setTimeout(r, RATE_LIMIT_WAIT_MS));
  }
  throw new Error(`login ${email} still rate-limited`);
}

test.describe.configure({ mode: 'serial' });

let owner: BrowserContext;
let staff: BrowserContext;
let admin: BrowserContext;
let saharaOwner: BrowserContext;
let customer: BrowserContext;
let storeId: string;

test.beforeAll(async ({ browser }) => {
  test.setTimeout(240_000);
  owner = await browser.newContext();
  await authenticate(owner);
  storeId = await auraStoreId(owner.request);

  staff = await browser.newContext();
  const s = await login(staff.request, 'staff@aura.dev', 'Staff@1234');
  expect(s.res.ok(), JSON.stringify(s.body)).toBeTruthy();

  admin = await browser.newContext();
  const a = await login(admin.request, 'admin@dukkan.dev', 'Admin@1234');
  expect(a.res.ok(), JSON.stringify(a.body)).toBeTruthy();

  saharaOwner = await browser.newContext();
  const sh = await login(saharaOwner.request, 'owner@sahara.dev', 'Merchant@1234');
  expect(sh.res.ok(), JSON.stringify(sh.body)).toBeTruthy();

  customer = await browser.newContext();
  const c = await customer.request.post('/api/storefront/aura/account/login', {
    data: { email: 'customer@aura.dev', password: 'Customer@1234' },
  });
  expect(c.ok(), `customer login ${c.status()}`).toBeTruthy();
});

test.afterAll(async () => {
  await Promise.all([owner, staff, admin, saharaOwner, customer].map((c) => c?.close()));
});

test('customer logout revokes the session server-side', async () => {
  expect((await customer.request.get('/api/storefront/aura/account/me')).status()).toBe(200);
  expect((await customer.request.post('/api/storefront/aura/account/logout')).ok()).toBeTruthy();
  expect((await customer.request.get('/api/storefront/aura/account/me')).status()).toBe(401);
});

test('merchant_staff cannot mint API keys or delete products', async () => {
  const key = await staff.request.post('/api/merchant/api-keys', {
    headers: { 'x-store-id': storeId },
    data: { name: 'staff key' },
  });
  expect(key.status()).toBe(403);
  expect((await key.json()).message).toBe('OWNER_ONLY');

  const created = await owner.request.post('/api/merchant/products', {
    headers: { 'x-store-id': storeId },
    data: { nameAr: 'RBAC test', nameEn: 'RBAC test', price: 100, stock: 2, status: 'draft' },
  });
  expect(created.ok()).toBeTruthy();
  const product = (await created.json()).product as { id: string };
  try {
    const del = await staff.request.delete(`/api/merchant/products/${product.id}`, {
      headers: { 'x-store-id': storeId },
    });
    expect(del.status()).toBe(403);
    const bulk = await staff.request.post('/api/merchant/products/bulk', {
      headers: { 'x-store-id': storeId },
      data: { action: 'delete', ids: [product.id] },
    });
    expect(bulk.status()).toBe(403);
  } finally {
    await owner.request.delete(`/api/merchant/products/${product.id}`, {
      headers: { 'x-store-id': storeId },
    });
  }
});

test('webhook URL rejects SSRF targets', async () => {
  for (const url of [
    'http://169.254.169.254/latest/meta-data/',
    'http://localhost:4000/api/health',
    'http://127.0.0.1/',
    'http://[::1]/',
  ]) {
    const res = await owner.request.patch('/api/merchant/settings', {
      headers: { 'x-store-id': storeId },
      data: { appearance: { webhookUrl: url } },
    });
    expect(res.status(), url).toBe(400);
  }
});

test('uploads reject spoofed image content types', async () => {
  const res = await owner.request.post('/api/merchant/uploads', {
    headers: { 'x-store-id': storeId },
    multipart: {
      file: {
        name: 'fake.png',
        mimeType: 'image/png',
        buffer: Buffer.from('<html><script>alert(1)</script></html>'),
      },
    },
  });
  expect(res.status()).toBe(400);
  expect((await res.json()).message).toBe('INVALID_FILE_TYPE');
});

test('merchant text is escaped in product JSON-LD, sanitized pages and security headers are present', async ({
  page,
}) => {
  const xss = '</script><script>window.__xss=1</script>';
  const created = await owner.request.post('/api/merchant/products', {
    headers: { 'x-store-id': storeId },
    data: { nameAr: xss, nameEn: `XSS ${Date.now()}`, descriptionAr: xss, price: 1000, stock: 5, status: 'active' },
  });
  expect(created.ok()).toBeTruthy();
  const product = (await created.json()).product as { id: string; slug: string };
  const pageRes = await owner.request.post('/api/merchant/pages', {
    headers: { 'x-store-id': storeId },
    data: {
      slug: `xss-${Date.now()}`,
      titleAr: 'XSS',
      titleEn: 'XSS',
      bodyAr: '<p>ok</p><script>alert(1)</script><a href="javascript:alert(1)">x</a>',
      bodyEn: '<p>ok</p>',
    },
  });
  expect(pageRes.ok()).toBeTruthy();
  const createdPage = (await pageRes.json()).page as { id: string; bodyAr: string };
  try {
    expect(createdPage.bodyAr).not.toContain('<script');
    expect(createdPage.bodyAr).not.toContain('javascript:');
    await page.goto(`/ar/s/aura/p/${product.slug}`);
    await page.locator('.storefront[data-hydrated="true"]').waitFor();
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
    const head = await page.locator('head').innerHTML();
    expect(head).not.toContain('</script><script>window.__xss=1');
  } finally {
    await owner.request.delete(`/api/merchant/products/${product.id}`, { headers: { 'x-store-id': storeId } });
    await owner.request.delete(`/api/merchant/pages/${createdPage.id}`, { headers: { 'x-store-id': storeId } });
  }

  const web = await page.request.get('/ar');
  expect(web.headers()['content-security-policy']).toContain("default-src 'self'");
  expect(web.headers()['x-content-type-options']).toBe('nosniff');
  expect(web.headers()['x-frame-options']).toBe('SAMEORIGIN');
  expect(web.headers()['referrer-policy']).toBeTruthy();
  const api = await page.request.get('/api/health');
  expect(api.headers()['content-security-policy']).toContain("default-src 'self'");
  expect(api.headers()['x-content-type-options']).toBe('nosniff');
});

test('suspending a store blocks login, API access and storefront sales', async ({ playwright }) => {
  const stores = (await (await admin.request.get('/api/admin/stores?limit=100')).json()) as {
    items: { id: string; slug: string }[];
  };
  const sahara = stores.items.find((s) => s.slug === 'sahara');
  expect(sahara).toBeTruthy();
  const me = (await (await saharaOwner.request.get('/api/auth/me')).json()) as {
    user: { stores: { id: string; slug: string }[] };
  };
  const saharaStore = me.user.stores.find((s) => s.slug === 'sahara')!;
  try {
    const suspend = await admin.request.patch(`/api/admin/stores/${sahara!.id}`, { data: { status: 'suspended' } });
    expect(suspend.ok()).toBeTruthy();

    // Old token already issued before suspension loses API access.
    const oldTokenCall = await saharaOwner.request.get('/api/merchant/products', {
      headers: { 'x-store-id': saharaStore.id },
    });
    expect(oldTokenCall.status()).toBe(403);
    expect((await oldTokenCall.json()).message).toBe('STORE_SUSPENDED');

    // New login is rejected for a suspended-only merchant.
    const fresh = await playwright.request.newContext({ baseURL: 'http://localhost:3000' });
    const { res: loginRes, body: loginBody } = await login(fresh, 'owner@sahara.dev', 'Merchant@1234');
    expect(loginRes.status()).toBe(403);
    expect(loginBody.message).toBe('STORE_SUSPENDED');
    await fresh.dispose();

    // Storefront stops selling.
    const storefront = await saharaOwner.request.get('/api/storefront/sahara');
    expect(storefront.status()).toBe(403);
    expect((await storefront.json()).message).toBe('STORE_INACTIVE');
  } finally {
    const restore = await admin.request.patch(`/api/admin/stores/${sahara!.id}`, { data: { status: 'active' } });
    expect(restore.ok()).toBeTruthy();
  }
});

// Runs last: logout bumps the user's token version, so the shared staff session dies here.
test('logout revokes the session server-side', async () => {
  expect((await staff.request.get('/api/auth/me')).status()).toBe(200);
  expect((await staff.request.post('/api/auth/logout')).ok()).toBeTruthy();
  expect((await staff.request.get('/api/auth/me')).status()).toBe(401);
  const refresh = await staff.request.post('/api/auth/refresh');
  expect(refresh.ok()).toBeTruthy();
  expect((await refresh.json()).user).toBeNull();
});
