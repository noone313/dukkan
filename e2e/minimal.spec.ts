// FIX: E2E test for Minimal RTL/LTR, header styles, purchase flow, and themeOptions save/apply + API validation
import { expect, test } from '@playwright/test';
import { appearanceIsolation, auraStoreId, loginAsOwner } from './appearance';

appearanceIsolation();

test('minimal renders RTL/LTR, previews options, and completes product-to-cart flow', async ({ page }) => {
  await page.goto('/ar/s/aura?preview=1&theme=minimal');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('minimal-home')).toBeVisible();
  await expect(page.getByTestId('minimal-header')).toHaveAttribute('data-header-style', 'center');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  // Preview params are derived from the shared schema and apply on first render
  await page.goto('/ar/s/aura?preview=1&theme=minimal&gridColumns=2&showSku=true&headerStyle=split');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const home = page.getByTestId('minimal-home');
  await expect(home).toHaveAttribute('data-grid-columns', '2');
  await expect(home).toHaveAttribute('data-show-sku', 'true');
  await expect(home).toHaveAttribute('data-header-style', 'split');
  await expect(page.getByTestId('minimal-header')).toHaveAttribute('data-header-style', 'split');
  await expect(page.locator('[data-testid="product-card"][data-show-sku="true"]').first()).toBeVisible();

  await page.goto('/ar/s/aura/products?preview=1&theme=minimal&gridColumns=2');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('minimal-listing')).toHaveAttribute('data-grid-columns', '2');

  await page.goto('/en/s/aura?preview=1&theme=minimal');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('minimal-home')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  const list = await (await page.request.get('/api/storefront/aura/products?limit=48')).json();
  let purchasable: { slug: string } | undefined;
  for (const p of list.items as { slug: string; stock: number }[]) {
    if (p.stock <= 0) continue;
    const detail = await (await page.request.get(`/api/storefront/aura/products/${p.slug}`)).json();
    if ((detail.variants ?? []).length === 0) {
      purchasable = p;
      break;
    }
  }
  expect(purchasable, 'aura needs an in-stock product without variants').toBeTruthy();
  await page.goto(`/ar/s/aura/p/${purchasable!.slug}?preview=1&theme=minimal`);
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  await expect(page.getByTestId('minimal-product')).toBeVisible();
  await expect(page.locator('h1').first()).toBeVisible();

  await page.getByRole('button', { name: 'أضف إلى السلة' }).first().click();
  await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 8000 });
});

test('merchant saves minimal themeOptions and storefront applies them', async ({ page }) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);

  // Security check: API rejects invalid minimal options and unknown keys
  for (const bad of [
    { gridColumns: '1' },
    { showSku: 'yes' },
    { headerStyle: 'left' },
    { hacker: true },
  ]) {
    const res = await page.request.patch('/api/merchant/settings', {
      headers: { 'x-store-id': storeId },
      data: { appearance: { themeOptions: { minimal: bad } } },
    });
    expect(res.status(), JSON.stringify(bad)).toBe(400);
  }

  await page.goto('/ar/dashboard/appearance?store=aura');
  await page.getByRole('button', { name: /Minimal/ }).click();
  await expect(page.getByTestId('minimal-options-card')).toBeVisible();
  await page.getByLabel('عدد أعمدة الشبكة').selectOption('4');
  await page.getByLabel('إظهار رمز المنتج في الشبكة').check();
  await page.getByLabel('شكل الترويسة').selectOption('split');
  const savePromise = page.waitForResponse(
    (res) => res.url().includes('/api/merchant/settings') && res.request().method() === 'PATCH',
  );
  await page.getByRole('button', { name: 'حفظ' }).click();
  const saveRes = await savePromise;
  expect(saveRes.ok(), `${saveRes.status()}: ${await saveRes.text()}`).toBeTruthy();

  // Home: split header, 4 columns, SKU shown on cards
  await page.goto('/ar/s/aura');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const home = page.getByTestId('minimal-home');
  await expect(home).toHaveAttribute('data-grid-columns', '4');
  await expect(home).toHaveAttribute('data-show-sku', 'true');
  await expect(home).toHaveAttribute('data-header-style', 'split');
  await expect(page.getByTestId('minimal-header')).toHaveAttribute('data-header-style', 'split');
  await expect(page.locator('[data-testid="product-card"][data-show-sku="true"]').first()).toBeVisible();

  // Listing: 4 columns actually rendered on desktop, SKU option reflected
  await page.goto('/ar/s/aura/products');
  await page.locator('.storefront[data-hydrated="true"]').waitFor();
  const listing = page.getByTestId('minimal-listing');
  await expect(listing).toHaveAttribute('data-grid-columns', '4');
  await expect(listing).toHaveAttribute('data-show-sku', 'true');
  const cols = await page
    .getByTestId('minimal-grid')
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);
  expect(cols).toBe(4);
});
