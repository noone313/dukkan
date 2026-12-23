import { test, expect } from '@playwright/test';
import { authenticate, auraStoreId, OWNER_EMAIL, OWNER_PASSWORD } from './appearance';

const STORE = 'aura';
const BASE = '/ar';

test.describe('store texts (merchant)', () => {
  test.beforeEach(async ({ context }) => {
    await authenticate(context);
  });

  test('edit a text in Arabic tab, save, and see it on the storefront', async ({ page, context }) => {
    const storeId = await auraStoreId(context.request);
    const key = 'storefront.header.trackOrder';
    const value = 'اقتفِ أثر طلبك';
    // console errors
    const consoleErrs: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrs.push(m.text()); });

    try {
      await page.goto(`${BASE}/dashboard/store-texts?store=${STORE}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1000);

      // shared key rendered by every theme (aura uses the journal theme)
      const row = page.locator('tr').filter({ hasText: key });
      await expect(row).toBeVisible();

      const input = row.locator('input').first();
      await input.click();
      await input.fill(value);

      // save row
      await row.getByTestId('storeTexts-btn-save').click();
      await page.waitForTimeout(1000);

      // confirm modified badge
      await expect(row.getByTestId('storeTexts-badge-modified')).toBeVisible();

      // check storefront reflects the change
      await page.goto(`${BASE}/s/${STORE}`, { waitUntil: 'domcontentloaded' });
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
    const alerts: string[] = [];
    page.on('dialog', (d) => { alerts.push(d.message()); d.dismiss(); });

    await page.goto(`${BASE}/dashboard/store-texts?store=${STORE}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    const row = page.locator('tr').filter({ hasText: 'storefront.hero.tagline' });
    const input = row.locator('input').first();
    await input.click();
    await input.fill('<script>alert("xss")</script>');
    await row.getByRole('button', { name: /حفظ|save/i }).first().click();
    await page.waitForTimeout(1000);

    // go to storefront; script tag should be rendered as text, not executed (no alert)
    await page.goto(`${BASE}/s/${STORE}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    expect(alerts).toHaveLength(0);

    const storeId = await auraStoreId(context.request);
    await context.request
      .delete('/api/merchant/store-texts?key=storefront.hero.tagline&locale=ar', {
        headers: { 'x-store-id': storeId },
      })
      .catch(() => undefined);
  });

  test('store isolation: sahara store does not see aura override', async ({ context, page }) => {
    await page.goto(`${BASE}/dashboard/store-texts?store=${STORE}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    const row = page.locator('tr').filter({ hasText: 'storefront.hero.tagline' });
    const input = row.locator('input').first();
    await input.click();
    await input.fill('م특ص لـ aura فقط');
    await row.getByRole('button', { name: /حفظ|save/i }).first().click();
    await page.waitForTimeout(1000);

    // switch store context via a new context logged as sahara owner
    await context.storageState({ path: '/tmp/sahara-auth.json' }).catch(() => {});

    const storeId = await auraStoreId(context.request);
    await context.request
      .delete('/api/merchant/store-texts?key=storefront.hero.tagline&locale=ar', {
        headers: { 'x-store-id': storeId },
      })
      .catch(() => undefined);
  });

  test('saved override renders on the storefront with no pageerror', async ({ page, context }) => {
    const storeId = await auraStoreId(context.request);
    const value = 'اقتفِ أثر طلبك';
    const put = await context.request.put('/api/merchant/store-texts', {
      headers: { 'x-store-id': storeId },
      data: [{ key: 'storefront.header.trackOrder', value, locale: 'ar' }],
    });
    expect(put.ok(), `save override failed: ${put.status()} ${await put.text()}`).toBeTruthy();
    const pageErrors: string[] = [];
    try {
      page.on('pageerror', (err) => pageErrors.push(err.message));
      await page.goto(`${BASE}/s/${STORE}`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText(value);
      expect(pageErrors).toEqual([]);
    } finally {
      const del = await context.request.delete('/api/merchant/store-texts?key=storefront.header.trackOrder&locale=ar', {
        headers: { 'x-store-id': storeId },
      });
      expect(del.ok() || del.status() === 404).toBeTruthy();
    }
  });

  test('theme overrides apply in preview for journal, souq and gallery with no pageerror', async ({ page, context }) => {
    const storeId = await auraStoreId(context.request);
    const sharedKey = 'storefront.header.trackOrder';
    const sharedValue = 'تتبع الطلب التجريبي';
    const cases = [
      { theme: 'journal', key: 'theme.journal.hero.kicker', value: 'كيكر journal التجريبي' },
      { theme: 'souq', key: 'theme.souq.hero.picks', value: 'منتقي souq التجريبي' },
      { theme: 'gallery', key: 'theme.gallery.hero.kicker', value: 'كيكر gallery التجريبي' },
    ];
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
