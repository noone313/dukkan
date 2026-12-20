// FIX: E2E test for Market RTL/LTR, purchase flow, and themeOptions save/apply + API validation
import { expect, test } from '@playwright/test';
import { appearanceIsolation, auraStoreId, loginAsOwner } from './appearance';

appearanceIsolation();

test('market renders RTL/LTR and completes product-to-cart flow', async ({ page }) => {
  await page.goto('/ar/s/aura?preview=1&theme=market');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-testid="hero"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await page.goto('/en/s/aura?preview=1&theme=market');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-testid="hero"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  // Pick an in-stock product at runtime: repeated checkout tests can drain a fixed product's stock.
  const list = await (await page.request.get('/api/storefront/aura/products?limit=48')).json();
  const purchasable = (list.items as { slug: string; stock: number }[]).find((p) => p.stock > 0);
  expect(purchasable, 'aura needs at least one in-stock product').toBeTruthy();
  await page.goto(`/ar/s/aura/p/${purchasable!.slug}?preview=1&theme=market`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('h1').first()).toBeVisible();

  await page.getByRole('button', { name: 'أضف إلى السلة' }).first().click();
  await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 8000 });
});

test('merchant saves market themeOptions and storefront applies them', async ({ page }) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);

  // Security check: API rejects invalid themeOptions enum, non-boolean toggle, and unknown keys
  for (const bad of [
    { gridDensity: 'evil' },
    { showSidebar: 'yes' },
    { hacker: true },
  ]) {
    const res = await page.request.patch('/api/merchant/settings', {
      headers: { 'x-store-id': storeId },
      data: { appearance: { themeOptions: { market: bad } } },
    });
    expect(res.status(), JSON.stringify(bad)).toBe(400);
  }

  // Baseline: default market shows sidebars and discount badges
  await page.goto('/ar/s/aura/products?preview=1&theme=market');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('market-sidebar')).toBeVisible();
  expect(await page.getByTestId('market-discount-badge').count()).toBeGreaterThan(0);

  await page.goto('/ar/dashboard/appearance?store=aura');
  await page.getByRole('button', { name: /Market/ }).click();
  await expect(page.getByTestId('market-options-card')).toBeVisible();
  await page.getByLabel('كثافة الشبكة').selectOption('compact');
  await page.getByLabel('إظهار الشريط الجانبي للتصنيفات').uncheck();
  await page.getByLabel('إظهار شارة الخصم').uncheck();
  const savePromise = page.waitForResponse(
    (res) => res.url().includes('/api/merchant/settings') && res.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'حفظ' }).click();
  const saveRes = await savePromise;
  expect(saveRes.ok(), `${saveRes.status()}: ${await saveRes.text()}`).toBeTruthy();

  // Home: compact density, no sidebar, no discount badges
  await page.goto('/ar/s/aura');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const home = page.getByTestId('market-home');
  await expect(home).toHaveAttribute('data-grid-density', 'compact');
  await expect(home).toHaveAttribute('data-show-sidebar', 'false');
  await expect(page.getByTestId('market-sidebar')).toHaveCount(0);
  await expect(page.locator('[data-testid="product-card"][data-grid-density="compact"]').first()).toBeVisible();
  await expect(page.getByTestId('market-discount-badge')).toHaveCount(0);

  // Listing: sidebar hidden and discount badges hidden
  await page.goto('/ar/s/aura/products');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-show-sidebar="false"][data-grid-density="compact"]')).toBeVisible();
  await expect(page.getByTestId('market-sidebar')).toHaveCount(0);
  await expect(page.locator('[data-testid="product-card"][data-grid-density="compact"]').first()).toBeVisible();
  await expect(page.getByTestId('market-discount-badge')).toHaveCount(0);
});
