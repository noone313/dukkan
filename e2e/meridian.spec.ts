// FIX: added E2E test for Meridian RTL/LTR, purchase flow, and meridian themeOptions save/apply + API validation
import { expect, test } from '@playwright/test';
import { addToCart, appearanceIsolation, auraStoreId, loginAsOwner, pickPurchasableProduct } from './appearance';

appearanceIsolation();

test('meridian renders RTL/LTR and completes product-to-cart flow', async ({ page }) => {
  await page.goto('/ar/s/aura?preview=1&theme=meridian');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-testid="hero"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await page.goto('/en/s/aura?preview=1&theme=meridian');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-testid="hero"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  const firstProductHref = await page.locator('[data-testid="product-card"] a').first().getAttribute('href');
  expect(firstProductHref).toBeTruthy();
  const purchasable = await pickPurchasableProduct(page.request);
  await page.goto(`/ar/s/aura/p/${purchasable.slug}?preview=1&theme=meridian`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-testid="product-title"]')).toBeVisible();
  await addToCart(page);
});

test('merchant saves meridian themeOptions and storefront applies them', async ({ page }) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);

  // Security check: API rejects invalid CSS and invalid themeOptions enum
  const badColor = await page.request.patch('/api/merchant/settings', {
    headers: { 'x-store-id': storeId },
    data: { appearance: { primaryColor: 'javascript:alert(1)' } },
  });
  expect(badColor.status()).toBe(400);

  const badOpt = await page.request.patch('/api/merchant/settings', {
    headers: { 'x-store-id': storeId },
    data: { appearance: { themeOptions: { meridian: { productView: 'evil' } } } },
  });
  expect(badOpt.status()).toBe(400);

  // Open Appearance, pick Meridian, set productView=full & showReviews=true, save
  await page.goto('/ar/dashboard/appearance?store=aura');
  await page.getByRole('button', { name: /Meridian/ }).click();
  await expect(page.getByTestId('meridian-options-card')).toBeVisible();
  await page.getByLabel('عرض صفحة المنتج').selectOption('full');
  await page.getByLabel('إظهار تقييمات العملاء').check();
  const savePromise = page.waitForResponse(
    (res) => res.url().includes('/api/merchant/settings') && res.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'حفظ' }).click();
  const saveRes = await savePromise;
  expect(saveRes.ok(), `${saveRes.status()}: ${await saveRes.text()}`).toBeTruthy();

  // Verify storefront product page applies productView=full and showReviews=true
  await page.goto('/ar/s/aura/p/cambodian-oud');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-product-view="full"]')).toBeVisible();
  await expect(page.getByTestId('product-reviews')).toBeVisible();
});
