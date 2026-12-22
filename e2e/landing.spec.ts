import { test, expect } from '@playwright/test';

const LOCALES = ['ar', 'en'] as const;

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth - window.innerWidth;
  });
  expect(overflow, 'horizontal overflow at mobile width').toBeLessThanOrEqual(1);
}

async function assertImagesLoaded(page: import('@playwright/test').Page) {
  const broken = await page.evaluate(() => {
    return Array.from(document.images)
      .filter((img) => img.complete && img.naturalWidth === 0)
      .map((img) => img.src);
  });
  expect(broken, 'images with zero naturalWidth').toEqual([]);
}

test.describe('landing page', () => {
  for (const locale of LOCALES) {
    test(`/${locale} renders with correct direction and meta`, async ({ page }) => {
      const resp = await page.goto(`/${locale}`, { waitUntil: 'networkidle' });
      expect(resp?.status()).toBe(200);

      const dir = locale === 'ar' ? 'rtl' : 'ltr';
      await expect(page.locator('html')).toHaveAttribute('dir', dir);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);

      await expect(page).toHaveTitle(/.+/);
      const metaDesc = page.locator('meta[name="description"]');
      if (await metaDesc.count() > 0) {
        await expect(metaDesc.first()).toHaveAttribute('content', /.+/);
      }

      // JSON-LD present and valid
      const ld = page.locator('script[type="application/ld+json"]');
      if (await ld.count() > 0) {
        const text = await ld.first().textContent();
        expect(text).toBeTruthy();
        const parsed = JSON.parse(text ?? '{}');
        expect(parsed['@context']).toBe('https://schema.org');
      }

      await expect(page.locator('#hero-heading')).toBeVisible();
    });

    test(`/${locale} has no horizontal overflow at 390px and images load`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/${locale}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      await assertNoHorizontalOverflow(page);
      await assertImagesLoaded(page);
    });

    test(`/${locale} accordion opens via <details>`, async ({ page }) => {
      await page.goto(`/${locale}`, { waitUntil: 'networkidle' });
      const details = page.locator('#faq details').first();
      await expect(details).toBeVisible();
      const openBefore = await details.evaluate((el) => el.hasAttribute('open'));
      if (!openBefore) {
        await details.locator('summary').click();
      }
      await expect(details).toHaveAttribute('open', '');
    });

    test(`/${locale} mobile menu opens and closes`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/${locale}`, { waitUntil: 'networkidle' });
      const toggle = page.locator('nav button[aria-expanded]').first();
      await expect(toggle).toBeVisible();
      const before = await toggle.getAttribute('aria-expanded');
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(before).toBe('false');
    });
  }

  test('language switch toggles between /ar and /en', async ({ page }) => {
    await page.goto('/ar', { waitUntil: 'networkidle' });
    const langButton = page.locator('button[aria-label="التبديل إلى الإنجليزية"]').first();
    await expect(langButton).toBeVisible();
    await langButton.click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });

  test('internal navigation links work (login, register, privacy, terms)', async ({ page }) => {
    await page.goto('/ar', { waitUntil: 'networkidle' });
    for (const href of ['/ar/login', '/ar/register', '/ar/privacy', '/ar/terms']) {
      const resp = await page.request.get(href);
      expect(resp.status(), `link ${href}`).toBe(200);
    }
  });

  test('images referenced on /ar all load', async ({ page }) => {
    await page.goto('/ar', { waitUntil: 'networkidle' });
    await assertImagesLoaded(page);
  });

  test('legacy merchant login and storefront still work', async ({ page }) => {
    const login = await page.request.get('/ar/login');
    expect(login.status()).toBe(200);
    const store = await page.request.get('/ar/s/aura');
    expect(store.status()).toBe(200);
  });
});
