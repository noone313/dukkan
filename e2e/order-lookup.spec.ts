import { expect, test, type APIRequestContext } from '@playwright/test';
import { pickPurchasableProduct } from './appearance';

// One serial test keeps the lookup API call budget under the 5/min per-IP limit.
test.describe.configure({ mode: 'serial' });

async function createCodOrder(request: APIRequestContext, name: string, phone: string) {
  const purchasable = await pickPurchasableProduct(request);
  const detail = (await (await request.get(`/api/storefront/aura/products/${purchasable.slug}`)).json()) as {
    product: { id: string };
  };
  const add = await request.post('/api/storefront/aura/cart/items', {
    data: { productId: detail.product.id, qty: 1 },
  });
  expect(add.ok(), `add to cart failed: ${add.status()} ${await add.text()}`).toBeTruthy();
  const config = (await (await request.get('/api/storefront/aura')).json()) as {
    shippingMethods: { id: string }[];
  };
  const checkout = await request.post('/api/storefront/aura/checkout', {
    data: {
      email: `lookup-${Date.now()}@example.com`,
      name,
      phone,
      city: 'بغداد',
      street: 'شارع التتبع 7',
      shippingMethodId: config.shippingMethods[0]!.id,
      paymentMethod: 'cod',
    },
  });
  expect(checkout.ok(), `checkout failed: ${checkout.status()} ${await checkout.text()}`).toBeTruthy();
  return (await checkout.json()) as { orderNumber: number };
}

test('order lookup by name and phone: matches, hides data, blocks abuse and stays isolated', async ({ page }) => {
  test.setTimeout(90_000);
  const dialogs: string[] = [];
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.message());
    void dialog.dismiss();
  });

  const localPhone = `077${String(Date.now()).slice(-8)}`;
  const intlPhone = `+9647${localPhone.slice(2)}`;
  const orderName = 'عَلِي حَسَن كَاظِم';
  const order = await createCodOrder(page.request, orderName, localPhone);

  // 1) UI happy path: local 07 format, one word + diacritics from the buyer.
  await page.goto('/ar/s/aura/track');
  await page.getByRole('button', { name: 'تتبّع' }).click();
  await expect(page.getByText('اكتب اسمك الكامل')).toBeVisible();
  await page.getByLabel('اسم العميل').fill('عَلِي حَسَن');
  await page.getByLabel('رقم الهاتف').fill(localPhone);
  const firstResponse = page.waitForResponse(
    (res) => res.url().includes('/orders/lookup') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'تتبّع' }).click();
  expect((await firstResponse).status()).toBe(200);
  const card = page.locator('section li').filter({ hasText: `#${order.orderNumber}` }).first();
  await expect(card).toBeVisible();
  await expect(card.getByText('الدفع عند الاستلام')).toBeVisible();
  await expect(card.getByText('قيد الانتظار').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'تتبّع طلبي' }).first()).toBeVisible();

  // The card opens the existing tracking-by-code page.
  await card.getByRole('link', { name: 'عرض التفاصيل' }).click();
  await expect(page).toHaveURL(/\/ar\/s\/aura\/track\/[A-Z0-9]+/);
  await expect(page.getByText(new RegExp(`#${order.orderNumber}`))).toBeVisible();

  // 2) International +964 format matches the same order, and the response is minimal.
  const intlRes = await page.request.post('/api/storefront/aura/orders/lookup', {
    data: { name: 'علي حسن', phone: intlPhone },
  });
  expect(intlRes.status()).toBe(200);
  const intlText = await intlRes.text();
  const intlBody = JSON.parse(intlText) as {
    orders: {
      number: number;
      status: string;
      trackingCode: string;
      items: { nameAr: string; nameEn: string; qty: number; variant: unknown }[];
      timeline: { type: string; createdAt: string }[];
    }[];
  };
  const hit = intlBody.orders.find((entry) => entry.number === order.orderNumber);
  expect(hit).toBeTruthy();
  expect(hit!.trackingCode).toBeTruthy();
  expect(hit!.items[0]!.qty).toBe(1);
  expect(intlText).not.toContain(localPhone);
  expect(intlText).not.toContain(intlPhone);
  expect(intlText.toLowerCase()).not.toContain('@example.com');
  expect(intlText).not.toContain('شارع التتبع');
  expect(intlText).not.toMatch(/"email"|"phone"|"address"|"notes"|"shippingName"|"street"|"city"/);

  // 3) XSS in the name: UI shows the friendly empty state, nothing executes or is reflected.
  await page.goto('/ar/s/aura/track');
  await page.getByLabel('اسم العميل').fill('<script>window.__xss=1</script>');
  await page.getByLabel('رقم الهاتف').fill(localPhone);
  const xssResponsePromise = page.waitForResponse(
    (res) => res.url().includes('/orders/lookup') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'تتبّع' }).click();
  const xssResponse = await xssResponsePromise;
  expect(xssResponse.status()).toBe(404);
  const failureBody = await xssResponse.text();
  expect(failureBody).not.toContain('script');
  expect(JSON.parse(failureBody)).toEqual({ statusCode: 404, message: 'NOT_FOUND', error: 'Not Found' });
  await expect(page.getByText('لم نجد طلبات لمطابقة')).toBeVisible();
  expect(dialogs).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  expect(await page.locator('main script').count()).toBe(0);

  // 4) Wrong phone returns the exact same failure body as the wrong name.
  const wrongPhoneRes = await page.request.post('/api/storefront/aura/orders/lookup', {
    data: { name: 'علي حسن', phone: `078${String(Date.now()).slice(-8)}` },
  });
  expect(wrongPhoneRes.status()).toBe(404);
  expect(await wrongPhoneRes.text()).toBe(failureBody);

  // 5) Tenant isolation: same name + phone against another store finds nothing.
  const otherStoreRes = await page.request.post('/api/storefront/sahara/orders/lookup', {
    data: { name: 'علي حسن', phone: localPhone },
  });
  expect(otherStoreRes.status()).toBe(404);
  expect(await otherStoreRes.text()).toBe(failureBody);

  // 6) Sixth lookup within a minute hits the strict IP rate limit, shown as a friendly state.
  await page.goto('/ar/s/aura/track');
  await page.getByLabel('اسم العميل').fill('علي حسن');
  await page.getByLabel('رقم الهاتف').fill(localPhone);
  const limitedResponsePromise = page.waitForResponse(
    (res) => res.url().includes('/orders/lookup') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'تتبّع' }).click();
  const limitedResponse = await limitedResponsePromise;
  expect(limitedResponse.status()).toBe(429);
  await expect(page.getByText('محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى.')).toBeVisible();
});
