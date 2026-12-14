import { expect, test } from '@playwright/test';

test('checkout from the storefront creates an order visible to the merchant', async ({ page, playwright }) => {
  const email = `e2e-${Date.now()}@example.com`;

  await page.goto('/ar/s/aura/p/cambodian-oud');
  await page.getByRole('button', { name: 'أضف إلى السلة' }).first().click();

  await page.goto('/ar/s/aura/checkout');
  await page.getByLabel('الاسم الكامل').fill('Ali E2E');
  await page.getByLabel('الهاتف').fill('+9647700000000');
  await page.getByLabel('البريد الإلكتروني').fill(email);
  await page.getByLabel('المدينة').fill('بغداد');
  await page.getByLabel('العنوان').fill('شارع الاختبار 12');
  await page.getByLabel('الدفع عند الاستلام').check();
  await page.getByRole('button', { name: 'تأكيد الطلب' }).click();

  await expect(page).toHaveURL(/\/ar\/s\/aura\/order\/\d+/);
  await expect(page.getByText('تم استلام طلبك!')).toBeVisible();
  const orderNumber = Number(page.url().match(/order\/(\d+)/)?.[1]);
  expect(orderNumber).toBeGreaterThan(0);

  const api = await playwright.request.newContext({ baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000' });
  const login = await api.post('/api/auth/login', {
    data: { email: 'owner@aura.dev', password: 'Merchant@1234' },
  });
  expect(login.ok()).toBeTruthy();
  const { user } = await login.json();
  const store = user.stores.find((s: { slug: string }) => s.slug === 'aura');

  const res = await api.get('/api/merchant/orders?limit=100', { headers: { 'x-store-id': store.id } });
  expect(res.ok()).toBeTruthy();
  const { items } = await res.json();
  expect(items.some((o: { number: number }) => o.number === orderNumber)).toBeTruthy();
  await api.dispose();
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

test('theme switch renders different branding instantly via preview', async ({ page }) => {
  const bg = async (url: string) => {
    await page.goto(url);
    return page.locator('.storefront').evaluate((el) => getComputedStyle(el).getPropertyValue('--st-bg').trim());
  };

  const obsidian = await bg('/ar/s/aura?preview=1&theme=obsidian');
  const linen = await bg('/ar/s/aura?preview=1&theme=linen');
  const saved = await bg('/ar/s/aura');

  expect(obsidian).not.toBe(linen);
  expect(saved).not.toBe(obsidian);
  expect(saved).not.toBe(linen);
});

const THEME_STORES = [
  { theme: 'atelier', url: '/s/aura' },
  { theme: 'linen', url: '/s/sahara' },
  { theme: 'obsidian', url: '/s/maison' },
  { theme: 'meridian', url: '/s/aura?preview=1&theme=meridian' },
];

for (const { theme, url } of THEME_STORES) {
  for (const locale of ['ar', 'en']) {
    test(`theme ${theme} (${locale}) renders cleanly on mobile`, async ({ page }) => {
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
