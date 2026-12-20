// FIX: E2E test for Boutique RTL/LTR, purchase flow, and themeOptions save/apply + API validation
import { expect, test } from '@playwright/test';
import { appearanceIsolation, auraStoreId, loginAsOwner } from './appearance';

appearanceIsolation();

test('boutique renders RTL/LTR and completes product-to-cart flow', async ({ page }) => {
  await page.goto('/ar/s/aura?preview=1&theme=boutique');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('boutique-home')).toBeVisible();
  await expect(page.locator('[data-testid="hero"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await page.goto('/ar/s/aura/products?preview=1&theme=boutique');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('boutique-listing')).toBeVisible();

  await page.goto('/en/s/aura?preview=1&theme=boutique');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('boutique-home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  const list = await (await page.request.get('/api/storefront/aura/products?limit=48')).json();
  const purchasable = (list.items as { slug: string; stock: number }[]).find((p) => p.stock > 0);
  expect(purchasable, 'aura needs at least one in-stock product').toBeTruthy();
  await page.goto(`/ar/s/aura/p/${purchasable!.slug}?preview=1&theme=boutique`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('boutique-product')).toBeVisible();
  await expect(page.locator('h1').first()).toBeVisible();

  await page.getByRole('button', { name: 'أضف إلى السلة' }).first().click();
  await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 8000 });
});

test('merchant saves boutique themeOptions and storefront applies them', async ({ page }) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);

  // Security check: API rejects invalid boutique options and unknown keys
  for (const bad of [
    { heroStyle: 'evil' },
    { cardHover: 'flip' },
    { showQuickAdd: 'yes' },
    { hacker: true },
  ]) {
    const res = await page.request.patch('/api/merchant/settings', {
      headers: { 'x-store-id': storeId },
      data: { appearance: { themeOptions: { boutique: bad } } },
    });
    expect(res.status(), JSON.stringify(bad)).toBe(400);
  }

  await page.goto('/ar/dashboard/appearance?store=aura');
  await page.getByRole('button', { name: /Boutique/ }).click();
  await expect(page.getByTestId('boutique-options-card')).toBeVisible();
  await page.getByLabel('شكل الواجهة').selectOption('split');
  await page.getByLabel('تأثير بطاقة المنتج').selectOption('second-image');
  await page.getByLabel('إظهار الإضافة السريعة').uncheck();
  const savePromise = page.waitForResponse(
    (res) => res.url().includes('/api/merchant/settings') && res.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'حفظ' }).click();
  const saveRes = await savePromise;
  expect(saveRes.ok(), `${saveRes.status()}: ${await saveRes.text()}`).toBeTruthy();

  // Home: split hero, second-image hover, quick add hidden
  await page.goto('/ar/s/aura');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const home = page.getByTestId('boutique-home');
  await expect(home).toHaveAttribute('data-hero-style', 'split');
  await expect(home).toHaveAttribute('data-card-hover', 'second-image');
  await expect(home).toHaveAttribute('data-show-quick-add', 'false');
  await expect(page.locator('[data-testid="hero"][data-hero-style="split"]')).toBeVisible();
  await expect(page.getByTestId('quick-add')).toHaveCount(0);
  await expect(page.locator('[data-testid="product-card"][data-card-hover="second-image"]').first()).toBeVisible();

  // Listing: options reflected on the grid and cards
  await page.goto('/ar/s/aura/products');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const listing = page.getByTestId('boutique-listing');
  await expect(listing).toHaveAttribute('data-card-hover', 'second-image');
  await expect(listing).toHaveAttribute('data-show-quick-add', 'false');
  await expect(page.getByTestId('quick-add')).toHaveCount(0);
});
