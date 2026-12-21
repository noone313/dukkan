// FIX: E2E test for Journal RTL/LTR, purchase flow, and themeOptions save/apply + API validation
import { expect, test } from '@playwright/test';
import { appearanceIsolation, auraStoreId, loginAsOwner } from './appearance';

appearanceIsolation();

test('journal renders RTL/LTR and completes product-to-cart flow', async ({ page }) => {
  await page.goto('/ar/s/aura?preview=1&theme=journal');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('journal-home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await page.goto('/en/s/aura?preview=1&theme=journal');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('journal-home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  const list = await (await page.request.get('/api/storefront/aura/products?limit=48')).json();
  // Skip products created by other specs (they can be deleted mid-run in a parallel suite).
  const purchasable = (list.items as { slug: string; stock: number; images: string[] }[]).find(
    (p) => p.stock > 0 && p.images.length > 0 && !/^(abandoned|e2e|cod-settlement|test)-/.test(p.slug),
  );
  expect(purchasable, 'aura needs at least one in-stock product').toBeTruthy();
  await page.goto(`/ar/s/aura/p/${purchasable!.slug}?preview=1&theme=journal`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('journal-product')).toBeVisible();
  await expect(page.locator('h1').first()).toBeVisible();

  await page.getByRole('button', { name: 'أضف إلى السلة' }).first().click();
  await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 8000 });
});

test('merchant saves journal themeOptions and storefront applies them', async ({ page }) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);

  // Security check: API rejects invalid journal options and unknown keys
  for (const bad of [
    { layoutStyle: 'evil' },
    { showAuthorByline: 'yes' },
    { featuredHero: 'mega' },
    { hacker: true },
  ]) {
    const res = await page.request.patch('/api/merchant/settings', {
      headers: { 'x-store-id': storeId },
      data: { appearance: { themeOptions: { journal: bad } } },
    });
    expect(res.status(), JSON.stringify(bad)).toBe(400);
  }

  const list = await (await page.request.get('/api/storefront/aura/products?limit=48')).json();
  // Skip products created by other specs (they can be deleted mid-run in a parallel suite).
  const purchasable = (list.items as { slug: string; stock: number; images: string[] }[]).find(
    (p) => p.stock > 0 && p.images.length > 0 && !/^(abandoned|e2e|cod-settlement|test)-/.test(p.slug),
  );
  expect(purchasable, 'aura needs at least one in-stock product').toBeTruthy();

  await page.goto('/ar/dashboard/appearance?store=aura');
  await page.getByRole('button', { name: /Journal/ }).click();
  await expect(page.getByTestId('journal-options-card')).toBeVisible();
  await page.getByLabel('شكل صفحة المنتجات').selectOption('list');
  await page.getByLabel('إظهار توقيع الكاتب').check();
  await page.getByLabel('اختيار المحرر الكبير').selectOption('off');
  const savePromise = page.waitForResponse(
    (res) => res.url().includes('/api/merchant/settings') && res.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'حفظ' }).click();
  const saveRes = await savePromise;
  expect(saveRes.ok(), `${saveRes.status()}: ${await saveRes.text()}`).toBeTruthy();

  // Home: featuredHero off replaces the large lead pick with a plain grid
  await page.goto('/ar/s/aura');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('journal-home')).toHaveAttribute('data-featured-hero', 'off');
  await expect(page.getByTestId('journal-featured-grid')).toBeVisible();
  await expect(page.getByTestId('journal-featured-lead')).toHaveCount(0);

  // Listing: layoutStyle list renders compact rows with byline
  await page.goto('/ar/s/aura/products');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-layout-style="list"]')).toBeVisible();
  await expect(page.getByTestId('journal-list')).toBeVisible();
  const row = page.getByTestId('journal-list-row').first();
  await expect(row).toBeVisible();
  await expect(row).toContainText('بقلم فريق الدار');

  // Product: showAuthorByline adds the byline under the title
  await page.goto(`/ar/s/aura/p/${purchasable!.slug}`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('journal-product')).toHaveAttribute('data-show-byline', 'true');
  await expect(page.getByTestId('journal-byline')).toBeVisible();
});
