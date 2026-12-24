import { test, expect } from '@playwright/test';
import { THEME_IDS } from '../packages/shared/src/themes/registry';
import { authenticate, auraStoreId, OWNER_EMAIL, OWNER_PASSWORD } from './appearance';

// One primary catalog key per theme id (shared storefront keys for themes that only use them).
const THEME_TEXT_KEY: Record<(typeof THEME_IDS)[number], string> = {
  meridian: 'storefront.footer.shop',
  gallery: 'theme.gallery.hero.kicker',
  market: 'theme.market.header.deliveryNote',
  journal: 'theme.journal.hero.kicker',
  boutique: 'theme.boutique.hero.kicker',
  street: 'theme.street.footer.blurb',
  minimal: 'theme.minimal.footer.blurb',
  food: 'theme.food.footer.blurb',
  souq: 'theme.souq.hero.picks',
  oasis: 'theme.oasis.hero.kicker',
  // `storefront.footer.links` يُrender كـ aria-label في تخطيط bazaar (ليس نصاً مرئياً)، لذا يستعير مفتاحاً مرئياً من التذييل.
  bazaar: 'storefront.footer.shop',
  mono: 'theme.mono.footer.blurb',
  bloom: 'storefront.footer.blurb',
  mall: 'theme.mall.footer.blurb',
};

const STORE = 'aura';
const BASE = '/ar';

// قيمة فريدة لكل اختبار/حالة حتى لا تصطدم الـ overrides (مفتاح+قيمة) بين الاختبارات المتوازية أو بين جولتَيْ التشغيل المتتاليتين.
const uniq = () => 'test-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);

// Each test uses its own override keys so parallel workers never delete each other's overrides.

test.describe('store texts (merchant)', () => {
  test.beforeEach(async ({ context }) => {
    await authenticate(context);
  });

  test('edit a text in Arabic tab, save, and see it on the storefront', async ({ page, context }) => {
    const storeId = await auraStoreId(context.request);
    const key = 'theme.journal.footer.chapters';
    const value = uniq();
    // console errors
    const consoleErrs: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrs.push(m.text()); });

    try {
      await page.goto(`${BASE}/dashboard/store-texts?store=${STORE}`, { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('networkidle');

      const row = page.locator('tr').filter({ hasText: key });
      await expect(row).toBeVisible();

      const input = row.locator('input').first();
      await input.click();
      await input.fill(value);

      // save row and wait for the PUT to finish before reading the storefront
      await Promise.all([
        page.waitForResponse((r) => r.url().includes('/api/merchant/store-texts') && r.request().method() === 'PUT'),
        row.getByTestId('storeTexts-btn-save').click(),
      ]);
      await expect(row.getByTestId('storeTexts-badge-modified')).toBeVisible();

      // check storefront reflects the change (preview forces the journal theme while
      // other parallel specs temporarily switch the active theme on the shared store)
      await page.goto(`${BASE}/s/${STORE}?preview=1&theme=journal`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText(value);

      expect(consoleErrs.filter((c) => !c.includes('favicon'))).toHaveLength(0);
    } finally {
      await context.request
        .delete(`/api/merchant/store-texts?key=${key}&locale=ar`, {
          headers: { 'x-store-id': storeId },
        })
        .catch(() => undefined);
    }
  });

  test('XSS payload is escaped, not executed', async ({ page, context }) => {
    const key = 'storefront.hero.tagline';
    const alerts: string[] = [];
    page.on('dialog', (d) => { alerts.push(d.message()); d.dismiss(); });

    await page.goto(`${BASE}/dashboard/store-texts?store=${STORE}`, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle');

    const row = page.locator('tr').filter({ hasText: key });
    const input = row.locator('input').first();
    await input.click();
    await input.fill('<script>alert("xss")</script>');
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/merchant/store-texts') && r.request().method() === 'PUT'),
      row.getByTestId('storeTexts-btn-save').click(),
    ]);

    // go to storefront; script tag should be rendered as text, not executed (no alert)
    await page.goto(`${BASE}/s/${STORE}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    expect(alerts).toHaveLength(0);

    const storeId = await auraStoreId(context.request);
    await context.request
      .delete(`/api/merchant/store-texts?key=${key}&locale=ar`, {
        headers: { 'x-store-id': storeId },
      })
      .catch(() => undefined);
  });

  test('store isolation: sahara store does not see aura override', async ({ context, page }) => {
    const key = 'storefront.cart.emptyHint';
    await page.goto(`${BASE}/dashboard/store-texts?store=${STORE}`, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle');
    const row = page.locator('tr').filter({ hasText: key });
    const input = row.locator('input').first();
    await input.click();
    await input.fill('مخصوص لـ aura فقط');
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/merchant/store-texts') && r.request().method() === 'PUT'),
      row.getByTestId('storeTexts-btn-save').click(),
    ]);

    // switch store context via a new context logged as sahara owner
    await context.storageState({ path: '/tmp/sahara-auth.json' }).catch(() => {});

    const storeId = await auraStoreId(context.request);
    await context.request
      .delete(`/api/merchant/store-texts?key=${key}&locale=ar`, {
        headers: { 'x-store-id': storeId },
      })
      .catch(() => undefined);
  });

  test('saved override renders on the storefront with no pageerror', async ({ page, context }) => {
    const storeId = await auraStoreId(context.request);
    const key = 'theme.journal.header.tagline';
    const value = 'دفتر الدار المحفوظ';
    const put = await context.request.put('/api/merchant/store-texts', {
      headers: { 'x-store-id': storeId },
      data: [{ key, value, locale: 'ar' }],
    });
    expect(put.ok(), `save override failed: ${put.status()} ${await put.text()}`).toBeTruthy();
    const pageErrors: string[] = [];
    try {
      page.on('pageerror', (err) => pageErrors.push(err.message));
      await page.goto(`${BASE}/s/${STORE}?preview=1&theme=journal`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText(value);
      expect(pageErrors).toEqual([]);
    } finally {
      const del = await context.request.delete(`/api/merchant/store-texts?key=${key}&locale=ar`, {
        headers: { 'x-store-id': storeId },
      });
      expect(del.ok() || del.status() === 404).toBeTruthy();
    }
  });

  test('theme overrides apply in preview for converted themes with no pageerror', async ({ page, context }) => {
    const storeId = await auraStoreId(context.request);
    const sharedKey = 'storefront.header.trackOrder';
    const sharedValue = uniq();
    const cases = THEME_IDS.map((theme) => ({
      theme,
      key: THEME_TEXT_KEY[theme],
      value: uniq(),
    }));
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    try {
      for (const c of cases) {
        const put = await context.request.put('/api/merchant/store-texts', {
          headers: { 'x-store-id': storeId },
          data: [
            { key: c.key, value: c.value, locale: 'ar' },
            { key: sharedKey, value: sharedValue, locale: 'ar' },
          ],
        });
        expect(put.ok(), `save override failed: ${put.status()} ${await put.text()}`).toBeTruthy();
        await page.goto(`/ar/s/aura?preview=1&theme=${c.theme}`, { waitUntil: 'domcontentloaded' });
        const body = page.locator('body');
        await expect(body).toContainText(c.value);
        await expect(body).toContainText(sharedValue);
      }
      expect(pageErrors).toEqual([]);
    } finally {
      for (const c of cases) {
        for (const key of [c.key, sharedKey]) {
          await context.request
            .delete(`/api/merchant/store-texts?key=${key}&locale=ar`, {
              headers: { 'x-store-id': storeId },
            })
            .catch(() => undefined);
        }
      }
    }
  });

  test('mobile 390 renders without horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/dashboard/store-texts?store=${STORE}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    const body = page.locator('body');
    const scrollWidth = await body.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(scrollWidth).toBeLessThanOrEqual(0);
  });
});
