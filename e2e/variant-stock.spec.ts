// FIX: variant products derive availability from variants, even when parent stock is 0.
import { expect, test } from '@playwright/test';
import { auraStoreId, loginAsOwner } from './appearance';

test('variant product with zero parent stock: add works for in-stock variant and disables for sold-out variant', async ({
  page,
}) => {
  await loginAsOwner(page);
  const storeId = await auraStoreId(page.request);
  const headers = { 'x-store-id': storeId };

  // Temporary product: parent stock 0, one in-stock variant, one sold-out variant.
  const createRes = await page.request.post('/api/merchant/products', {
    headers,
    data: {
      nameAr: 'منتج اختبار المتغيرات',
      nameEn: 'Variant stock test product',
      price: 50000,
      stock: 0,
      status: 'active',
      variants: [
        { nameAr: 'صغير', nameEn: 'Small', stock: 4 },
        { nameAr: 'كبير', nameEn: 'Large', stock: 0 },
      ],
    },
  });
  expect(createRes.ok(), `create failed: ${createRes.status()} ${await createRes.text()}`).toBeTruthy();
  const created = (await createRes.json()) as {
    product: { id: string; slug: string };
    variants: { id: string; nameEn: string; stock: number }[];
  };
  const inStock = created.variants.find((v) => v.stock > 0)!;
  const soldOut = created.variants.find((v) => v.stock === 0)!;

  try {
    // API rejects a sold-out variant
    const rejected = await page.request.post('/api/storefront/aura/cart/items', {
      data: { productId: created.product.id, variantId: soldOut.id, qty: 1 },
    });
    expect(rejected.status(), await rejected.text()).toBe(400);

    await page.goto(`/ar/s/aura/p/${created.product.slug}?preview=1&theme=journal`);
    await page.locator('.storefront[data-hydrated="true"]').waitFor();
    await expect(page.locator('h1').first()).toBeVisible();

    const addButton = page.getByRole('button', { name: 'أضف إلى السلة' }).first();
    // Parent stock is 0, but in-stock variants exist: button is the add button, waiting for a variant choice
    await expect(addButton).toBeVisible();
    await expect(addButton).toBeDisabled();

    // Pick the in-stock variant: add button enables and adds to cart
    await page.getByRole('button', { name: 'صغير' }).click();
    await expect(addButton).toBeEnabled();
    const addRes = page.waitForResponse(
      (res) => res.url().includes('/cart/items') && res.request().method() === 'POST',
    );
    await addButton.click();
    expect((await addRes).status()).toBe(201);
    await expect(page.locator('[data-cart-target]').first()).toContainText(/[1-9]/, { timeout: 8000 });

    // Pick the sold-out variant: add button disables with the sold-out label
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'كبير' }).click();
    const soldOutButton = page.getByRole('button', { name: 'نفد المخزون' }).first();
    await expect(soldOutButton).toBeVisible();
    await expect(soldOutButton).toBeDisabled();
  } finally {
    const del = await page.request.delete(`/api/merchant/products/${created.product.id}`, { headers });
    expect(del.ok(), `cleanup delete failed: ${del.status()}`).toBeTruthy();
  }
});
