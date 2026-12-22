import { expect, test } from '@playwright/test';
import { acquireAppearanceLock, authenticate, auraStoreId } from './appearance';

test('checkout from the storefront creates an order visible to the merchant', async ({ page, browser }) => {
  const email = `e2e-${Date.now()}@example.com`;

  // Pick an in-stock product without variants: stock drains across runs, and variant products need a variant choice.
  const list = await (await page.request.get('/api/storefront/aura/products?limit=48')).json();
  let slug = '';
  let bestStock = 0;
  for (const p of list.items as { slug: string; stock: number }[]) {
    if (p.stock <= bestStock) continue;
    const detail = await (await page.request.get(`/api/storefront/aura/products/${p.slug}`)).json();
    if ((detail.variants ?? []).length === 0) {
      slug = p.slug;
      bestStock = p.stock;
    }
  }
  expect(slug, 'aura needs an in-stock product without variants').toBeTruthy();
  // Pin the journal template for product + checkout so the test does not depend on aura's saved theme.
  await page.goto(`/ar/s/aura/p/${slug}?preview=1&theme=journal`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const addResponse = page.waitForResponse(
    (res) => res.url().includes('/cart/items') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'أضف إلى السلة' }).first().click();
  expect((await addResponse).status()).toBe(201);
  await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 10_000 });
  await page.waitForTimeout(800);
  await page.keyboard.press('Escape');

  await page.goto('/ar/s/aura/checkout?preview=1&theme=journal');
  await page.getByLabel('الاسم الكامل').fill('Ali E2E');
  await page.getByLabel('الهاتف').fill('+9647700000000');
  await page.getByLabel('البريد الإلكتروني').fill(email);
  // Journal checkout is an accordion: open delivery, then payment.
  await page.getByRole('button', { name: /التوصيل/ }).click();
  await page.getByLabel('المدينة').fill('بغداد');
  await page.getByLabel('العنوان').fill('شارع الاختبار 12');
  await page.getByRole('button', { name: /طريقة الدفع/ }).click();
  await page.getByLabel('الدفع عند الاستلام').check();
  await page.getByRole('button', { name: 'تأكيد الطلب' }).click();

  await expect(page).toHaveURL(/\/ar\/s\/aura\/order\/\d+/);
  await expect(page.getByText('تم استلام طلبك!')).toBeVisible();
  const orderNumber = Number(page.url().match(/order\/(\d+)/)?.[1]);
  expect(orderNumber).toBeGreaterThan(0);

  // Reuse the cached owner session instead of another login (login is throttled per IP).
  const api = await browser.newContext();
  await authenticate(api);
  const storeId = await auraStoreId(api.request);
  const res = await api.request.get('/api/merchant/orders?limit=100', { headers: { 'x-store-id': storeId } });
  expect(res.ok()).toBeTruthy();
  const { items } = await res.json();
  expect(items.some((o: { number: number }) => o.number === orderNumber)).toBeTruthy();
  await api.close();
});

test('market template completes the multi-step checkout', async ({ page }) => {
  // Pick an in-stock product without variants: studio-headphones drains across runs.
  const products = await (await page.request.get('/api/storefront/watt/products?limit=48')).json();
  let slug = '';
  let bestStock = 0;
  for (const product of products.items as { slug: string; stock: number }[]) {
    if (product.stock <= bestStock) continue;
    const detail = await (await page.request.get(`/api/storefront/watt/products/${product.slug}`)).json();
    if ((detail.variants ?? []).length === 0) {
      slug = product.slug;
      bestStock = product.stock;
    }
  }
  expect(slug, 'watt needs an in-stock product without variants').toBeTruthy();

  await page.goto(`/ar/s/watt/p/${slug}`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const addResponse = page.waitForResponse(
    (res) => res.url().includes('/cart/items') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'أضف إلى السلة' }).first().click();
  expect((await addResponse).status()).toBe(201);
  await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 10_000 });
  await page.waitForTimeout(800);
  await page.keyboard.press('Escape');
  await page.goto('/ar/s/watt/checkout');

  const next = async () => {
    const btn = page.getByRole('button', { name: 'متابعة' });
    await btn.waitFor();
    await btn.dispatchEvent('click');
    await page.waitForTimeout(150);
  };

  await page.getByLabel('الاسم الكامل').fill('Market E2E');
  await page.getByLabel('الهاتف').fill('+9647801111111');
  await page.getByLabel('البريد الإلكتروني').fill(`market-${Date.now()}@example.com`);
  await next();

  await page.getByLabel('المدينة').fill('بغداد');
  await page.getByLabel('العنوان').fill('شارع السوق 7');
  await next();

  await page.getByLabel('الدفع عند الاستلام').check();
  await next();
  await expect(page.getByRole('heading', { name: 'المراجعة' })).toBeVisible();
  await page.getByRole('button', { name: 'تأكيد الطلب' }).click();

  await expect(page).toHaveURL(/\/ar\/s\/watt\/order\/\d+/);
  await expect(page.getByText('تم استلام طلبك!')).toBeVisible();
});

test('merchant logs in, sees the overview and the seeded orders list', async ({ page }) => {
  await page.goto('/ar/login');
  await page.locator('input[type="email"]').fill('owner@aura.dev');
  await page.locator('input[type="password"]').fill('Merchant@1234');
  await page.getByRole('button', { name: 'تسجيل الدخول' }).click();

  await expect(page).toHaveURL(/\/ar\/dashboard/);
  await expect(page.getByText('نظرة عامة').first()).toBeVisible();

  await page.getByRole('link', { name: 'الطلبات' }).click();
  await expect(page).toHaveURL(/\/dashboard\/orders/);
  await expect(page.locator('table tbody tr').first()).toBeVisible();
});

test('template preview renders different branding instantly', async ({ page }) => {
  // Theme specs temporarily save aura's theme under the shared lock; wait for it
  // so the saved-theme comparison always reads aura's restored theme.
  const release = await acquireAppearanceLock();
  try {
    const bg = async (url: string) => {
      await page.goto(url);
      return page.locator('.storefront').evaluate((el) => getComputedStyle(el).getPropertyValue('--st-bg').trim());
    };

    const gallery = await bg('/ar/s/aura?preview=1&theme=gallery');
    const market = await bg('/ar/s/aura?preview=1&theme=market');
    const saved = await bg('/ar/s/aura');

    expect(gallery).not.toBe(market);
    expect(saved).not.toBe(gallery);
    expect(saved).not.toBe(market);
  } finally {
    await release();
  }
});

test('headings use the theme display font while the merchant body font stays intact', async ({ page }) => {
  const check = async (url: string) => {
    await page.goto(url);
    await page.locator('.storefront[data-hydrated="true"]').waitFor();
    return page.evaluate(() => ({
      h1: getComputedStyle(document.querySelector('.storefront h1')!).fontFamily,
      body: getComputedStyle(document.querySelector('.storefront')!).fontFamily,
    }));
  };
  const street = await check('/ar/s/aura?preview=1&theme=street&fontAr=readex');
  expect(street.h1).toContain('Tajawal');
  expect(street.body).toContain('Readex Pro');
  const gallery = await check('/ar/s/aura?preview=1&theme=gallery&fontAr=readex');
  expect(gallery.h1).toContain('Noto Naskh Arabic');
  expect(gallery.body).toContain('Readex Pro');
});

// Use preview=1&theme=... so the check is deterministic even while appearance specs run in parallel.
const TEMPLATES = [
  { theme: 'journal', url: '/s/aura?preview=1&theme=journal' },
  { theme: 'gallery', url: '/s/sahara?preview=1&theme=gallery' },
  { theme: 'market', url: '/s/watt?preview=1&theme=market' },
  { theme: 'meridian', url: '/s/maison?preview=1&theme=meridian' },
];

for (const { theme, url } of TEMPLATES) {
  for (const locale of ['ar', 'en']) {
    test(`template ${theme} (${locale}) renders cleanly on mobile`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
      page.on('pageerror', (err) => errors.push(String(err)));
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/${locale}${url}`);
      await expect(page.locator(`.storefront[data-theme="${theme}"]`)).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(2);
      expect(errors).toEqual([]);
    });
  }
}
