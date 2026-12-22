import { expect, test } from '@playwright/test';
import { addToCart, appearanceIsolation, auraStoreId, loginAsOwner, pickPurchasableProduct } from './appearance';

appearanceIsolation();

test('oasis renders RTL/LTR, fits 390px and completes product-to-cart', async ({ page }) => {
  await page.goto('/ar/s/aura?preview=1&theme=oasis');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('oasis-home')).toBeVisible();
  await expect(page.locator('[data-testid="hero"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await page.goto('/en/s/aura?preview=1&theme=oasis');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('oasis-home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ar/s/aura?preview=1&theme=oasis');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  await page.goto('/ar/s/aura/products?preview=1&theme=oasis');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('oasis-listing')).toBeVisible();

  const purchasable = await pickPurchasableProduct(page.request);
  await page.goto(`/ar/s/aura/p/${purchasable.slug}?preview=1&theme=oasis`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('oasis-product')).toBeVisible();
  await addToCart(page);
});

test('merchant saves oasis themeOptions and storefront applies them', async ({ page }) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);

  for (const bad of [
    { gridColumns: '5' },
    { gridStyle: 'evil' },
    { heroLayout: 'video' },
    { showFilters: 'yes' },
    { hacker: true },
  ]) {
    const res = await page.request.patch('/api/merchant/settings', {
      headers: { 'x-store-id': storeId },
      data: { appearance: { themeOptions: { oasis: bad } } },
    });
    expect(res.status(), JSON.stringify(bad)).toBe(400);
  }

  await page.goto('/ar/dashboard/appearance?store=aura');
  await page.getByRole('button', { name: /Oasis/ }).click();
  await expect(page.getByTestId('oasis-options-card')).toBeVisible();
  await page.getByLabel('عدد أعمدة الشبكة').selectOption('2');
  await page.getByLabel('شكل شبكة المنتجات').selectOption('gallery');
  await page.getByLabel('شكل الواجهة الرئيسية').selectOption('split');
  await page.getByLabel('إظهار شريط الفلاتر').uncheck();
  const savePromise = page.waitForResponse(
    (res) => res.url().includes('/api/merchant/settings') && res.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'حفظ' }).click();
  const saveRes = await savePromise;
  expect(saveRes.ok(), `${saveRes.status()}: ${await saveRes.text()}`).toBeTruthy();

  await page.goto('/ar/s/aura');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const home = page.getByTestId('oasis-home');
  await expect(home).toHaveAttribute('data-grid-columns', '2');
  await expect(home).toHaveAttribute('data-grid-style', 'gallery');
  await expect(home).toHaveAttribute('data-hero-style', 'split');
  await expect(page.locator('[data-testid="product-card"][data-grid-style="gallery"]').first()).toBeVisible();

  await page.goto('/ar/s/aura/products');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const listing = page.getByTestId('oasis-listing');
  await expect(listing).toHaveAttribute('data-show-filters', 'false');
  await expect(page.getByTestId('oasis-sidebar')).toHaveCount(0);
});
