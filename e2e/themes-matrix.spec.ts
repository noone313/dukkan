// One matrix for every registered theme: rendering (RTL/LTR, mobile, product-to-cart) and
// schema round-trips. A new theme needs no spec of its own unless it has unique behaviour.
import { expect, test, type BrowserContext } from '@playwright/test';
import { THEME_IDS, THEME_OPTION_SCHEMAS, themeOptionDefaults } from '../packages/shared/src/themes/registry';
import { acquireAppearanceLock, addToCart, authenticate, auraStoreId, pickPurchasableProduct } from './appearance';

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3000';
const PROBE_VALUES = [
  true,
  '4',
  '3',
  '2',
  'table',
  'gallery',
  'split',
  'overlay',
  'navy',
  'light',
  'editorial',
  'fullscreen',
  'comfortable',
  'uniform',
  'sticker',
  'badge',
  'grid',
  'center',
  'sharp',
  'pill',
];
const EVIL_VALUES = ['__evil__', 123, false, 'evil'];

test.describe.configure({ mode: 'serial' });

for (const id of THEME_IDS) {
  test(`${id}: renders home/listing/product in RTL and LTR, fits 390px and adds to cart`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));

    const open = async (path: string) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await page.locator('.storefront[data-hydrated="true"]').waitFor();
    };
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

    await open(`/ar/s/aura?preview=1&theme=${id}`);
    await expect(page.locator('.storefront')).toHaveAttribute('data-theme', id);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('main')).not.toBeEmpty();
    // A12: track-order link replaces every account link in the storefront chrome.
    await expect(page.locator('a[data-track-order-link]:visible').first()).toBeVisible();
    await expect(page.locator('a[href*="/account"]')).toHaveCount(0);

    await open(`/en/s/aura?preview=1&theme=${id}`);
    await expect(page.locator('.storefront')).toHaveAttribute('data-theme', id);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

    await open(`/ar/s/aura/products?preview=1&theme=${id}`);
    await expect(page.locator('.storefront')).toHaveAttribute('data-theme', id);
    await expect(page.locator('main')).not.toBeEmpty();

    await page.setViewportSize({ width: 390, height: 844 });
    await open(`/ar/s/aura?preview=1&theme=${id}`);
    expect(await overflow()).toBeLessThanOrEqual(1);
    // Mobile 390px: track-order link visible (footer, drawer or tab bar), no account link.
    await expect(page.locator('a[data-track-order-link]:visible').first()).toBeVisible();
    await expect(page.locator('a[href*="/account"]')).toHaveCount(0);
    await page.locator('a[data-track-order-link]:visible').first().click();
    await expect(page).toHaveURL(/\/ar\/s\/aura\/track(\?|$)/);
    expect(page.url()).toContain('preview=1');
    await expect(page.getByLabel('اسم العميل')).toBeVisible();
    await expect(page.getByLabel('رقم الهاتف')).toBeVisible();

    const purchasable = await pickPurchasableProduct(page.request);
    await open(`/ar/s/aura/p/${purchasable.slug}?preview=1&theme=${id}`);
    await expect(page.locator('h1').first()).toBeVisible();
    await addToCart(page);

    expect(errors, errors.join('\n')).toEqual([]);
  });
}

test('every theme schema saves its first option and rejects an evil value', async ({ browser }) => {
  test.setTimeout(120_000);
  const release = await acquireAppearanceLock();
  const context: BrowserContext = await browser.newContext({ baseURL: BASE_URL });
  try {
    await authenticate(context);
    const storeId = await auraStoreId(context.request);
    const headers = { 'x-store-id': storeId };
    const settingsRes = await context.request.get('/api/merchant/settings', { headers });
    expect(settingsRes.ok()).toBeTruthy();
    const settings = ((await settingsRes.json()) as { settings: { themeOptions?: Record<string, unknown> } })
      .settings;
    const originalOptions = settings.themeOptions ?? {};

    try {
      for (const id of THEME_IDS) {
        const schema = THEME_OPTION_SCHEMAS[id];
        const shape = schema.shape as Record<string, unknown>;
        const key = Object.keys(shape)[0]!;
        const probe = (value: unknown) => schema.safeParse({ [key]: value }).success;
        const valid = PROBE_VALUES.find(probe);
        const evil = EVIL_VALUES.find((value) => !probe(value));
        expect(valid, `${id}.${key} needs a valid probe`).toBeDefined();
        expect(evil, `${id}.${key} needs an invalid probe`).toBeDefined();

        const ok = await context.request.patch('/api/merchant/settings', {
          headers,
          data: { appearance: { themeOptions: { [id]: { [key]: valid } } } },
        });
        expect(ok.status(), `${id}.${key}=${String(valid)}`).toBe(200);

        const bad = await context.request.patch('/api/merchant/settings', {
          headers,
          data: { appearance: { themeOptions: { [id]: { [key]: evil } } } },
        });
        expect(bad.status(), `${id}.${key}=${String(evil)}`).toBe(400);
      }
    } finally {
      const themeOptions: Record<string, unknown> = {};
      for (const id of THEME_IDS) {
        themeOptions[id] = originalOptions[id] ?? themeOptionDefaults(id);
      }
      await context.request.patch('/api/merchant/settings', {
        headers,
        data: { appearance: { themeOptions } },
      });
    }
  } finally {
    await context.close();
    await release();
  }
});
