// FIX: E2E test for Gallery RTL/LTR, purchase flow, and themeOptions save/apply + API validation
import { expect, test } from '@playwright/test';
import { addToCart, appearanceIsolation, auraStoreId, loginAsOwner, pickPurchasableProduct } from './appearance';

appearanceIsolation();

test('gallery renders RTL/LTR and completes product-to-cart flow', async ({ page }) => {
  await page.goto('/ar/s/aura?preview=1&theme=gallery');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-testid="hero"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await page.goto('/en/s/aura?preview=1&theme=gallery');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-testid="hero"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  const purchasable = await pickPurchasableProduct(page.request);
  await page.goto(`/ar/s/aura/p/${purchasable.slug}?preview=1&theme=gallery`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('h1').first()).toBeVisible();
  await addToCart(page);
});

test('merchant saves gallery themeOptions and storefront applies them', async ({ page }) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);

  // Security check: API rejects invalid themeOptions enum and unknown keys
  const badGrid = await page.request.patch('/api/merchant/settings', {
    headers: { 'x-store-id': storeId },
    data: { appearance: { themeOptions: { gallery: { gridMode: 'evil' } } } },
  });
  expect(badGrid.status()).toBe(400);
  const badRatio = await page.request.patch('/api/merchant/settings', {
    headers: { 'x-store-id': storeId },
    data: { appearance: { themeOptions: { gallery: { imageRatio: '16:9' } } } },
  });
  expect(badRatio.status()).toBe(400);
  const badKey = await page.request.patch('/api/merchant/settings', {
    headers: { 'x-store-id': storeId },
    data: { appearance: { themeOptions: { gallery: { hacker: true } } } },
  });
  expect(badKey.status()).toBe(400);

  await page.goto('/ar/dashboard/appearance?store=aura');
  await page.getByRole('button', { name: /Gallery/ }).click();
  await expect(page.getByTestId('gallery-options-card')).toBeVisible();
  await page.getByLabel('شكل الشبكة').selectOption('masonry');
  await page.getByLabel('نسبة صورة المنتج').selectOption('1:1');
  await page.getByLabel('إظهار السعر').selectOption('hover');
  const savePromise = page.waitForResponse(
    (res) => res.url().includes('/api/merchant/settings') && res.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'حفظ' }).click();
  const saveRes = await savePromise;
  expect(saveRes.ok(), `${saveRes.status()}: ${await saveRes.text()}`).toBeTruthy();

  // Verify storefront listing applies masonry grid, 1:1 image ratio, and hover-only price
  await page.goto('/ar/s/aura/products');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.locator('[data-grid-mode="masonry"]')).toBeVisible();
  const card = page.locator('[data-testid="product-card"]').first();
  await expect(card).toHaveAttribute('data-image-ratio', '1:1');
  await expect(card).toHaveAttribute('data-price-visibility', 'hover');
  await expect(card.locator('.aspect-square').first()).toBeVisible();
  await expect(card.locator('span.opacity-0').first()).toBeAttached();
});
