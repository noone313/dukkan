const BASE = 'http://localhost:3000/api';

function jar() {
  const cookies = new Map();
  return {
    header: () => [...cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; '),
    absorb(res) {
      const raw = res.headers.getSetCookie?.() ?? [];
      for (const c of raw) {
        const [pair] = c.split(';');
        const i = pair.indexOf('=');
        if (i > 0) cookies.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
      }
    },
    get: (k) => cookies.get(k),
    clear: () => cookies.clear(),
  };
}

async function call(j, method, path, body, extraHeaders = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(j.header() ? { cookie: j.header() } : {}),
      ...extraHeaders,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  });
  j.absorb(res);
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text.slice(0, 300); }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(data)}`);
  return data;
}

const out = (label, v) => console.log(`${label}:`, typeof v === 'string' ? v : JSON.stringify(v));

const merchant = jar();
const login = await call(merchant, 'POST', '/auth/login', { email: 'owner@aura.dev', password: 'Merchant@1234' });
out('merchant user', login.user?.email);
const auraStore = login.user.stores.find((s) => s.slug === 'aura');
out('store', `${auraStore.name} (${auraStore.slug})`);
const storeH = { 'x-store-id': auraStore.id };

// 1. merchant creates bilingual product
const sku = `E2E-${Date.now()}`;
const product = await call(merchant, 'POST', '/merchant/products', {
  nameAr: `منتج اختبار ${sku}`,
  nameEn: `E2E Product ${sku}`,
  price: 25000,
  salePrice: null,
  stock: 7,
  status: 'active',
  descriptionAr: 'وصف تجريبي', descriptionEn: 'E2E description',
}, storeH);
out('created product', product.id ?? product.product?.id);

// 2. public storefront sees it (ar + en pages)
for (const locale of ['ar', 'en']) {
  const page = await fetch(`http://localhost:3000/${locale}/s/aura/p/${product.slug ?? product.product?.slug}`);
  const html = await page.text();
  const needle = locale === 'ar' ? 'منتج اختبار' : 'E2E Product';
  if (page.status !== 200 || !html.includes(needle)) throw new Error(`${locale} product page missing product (${page.status})`);
  out(`storefront ${locale}`, `${page.status} contains product`);
}

// 3. cart -> checkout COD
const shopper = jar();
const config = await call(shopper, 'GET', '/storefront/aura');
const ship = config.shippingMethods[0];
const products = await call(shopper, 'GET', '/storefront/aura/products?q=' + encodeURIComponent(sku));
const target = products.items[0];
if (!target) throw new Error('product not found in public listing');
await call(shopper, 'POST', '/storefront/aura/cart/items', { productId: target.id, qty: 1 });
const cart = await call(shopper, 'GET', '/storefront/aura/cart');
out('cart', `items=${cart.count} subtotal=${cart.subtotal}`);
const order = await call(shopper, 'POST', '/storefront/aura/checkout', {
  email: 'e2e@example.com', name: 'E2E Buyer', phone: '+9647700000000',
  city: 'بغداد', street: 'شارع الاختبار 1',
  shippingMethodId: ship.id, paymentMethod: 'cod',
});
out('order', `#${order.orderNumber ?? order.number} total=${order.totals?.total ?? order.total}`);
const orderNumber = order.orderNumber ?? order.number;

// 4. order lookup + dashboard order + status flow
await call(shopper, 'GET', `/storefront/aura/orders/lookup?number=${orderNumber}&email=e2e@example.com`);
const dashOrders = await call(merchant, 'GET', '/merchant/orders?limit=50', undefined, storeH);
const found = dashOrders.items.find((o) => o.number === orderNumber);
if (!found) throw new Error('new order missing from dashboard list');
await call(merchant, 'PATCH', `/merchant/orders/${found.id}/status`, { status: 'paid' }, storeH);
await call(merchant, 'PATCH', `/merchant/orders/${found.id}/status`, { status: 'processing' }, storeH);
const after = await call(merchant, 'GET', `/merchant/orders/${found.id}`, undefined, storeH);
out('order status', after.order?.status ?? after.status);
const inv = await fetch(`${BASE}/merchant/orders/${found.id}/invoice`, { headers: { ...storeH, cookie: merchant.header() } });
out('invoice', `${inv.status} ${inv.headers.get('content-type')} ${(await inv.arrayBuffer()).byteLength} bytes`);

// 5. customer account
const customer = jar();
await call(customer, 'POST', '/storefront/aura/account/login', { email: 'customer@aura.dev', password: 'Customer@1234' });
const myOrders = await call(customer, 'GET', '/storefront/aura/account/orders');
out('customer orders', myOrders.items?.length ?? myOrders.length);

// 6. admin suspend/reactivate sahara
const admin = jar();
await call(admin, 'POST', '/auth/login', { email: 'admin@dukkan.dev', password: 'Admin@1234' });
const stores = await call(admin, 'GET', '/admin/stores?limit=50');
const sahara = stores.items.find((s) => s.slug === 'sahara');
await call(admin, 'PATCH', `/admin/stores/${sahara.id}`, { status: 'suspended' });
const suspendedRes = await fetch('http://localhost:3000/ar/s/sahara');
const suspendedHtml = await suspendedRes.text();
out('suspended store page', `${suspendedRes.status} unavailable=${suspendedHtml.includes('المتجر غير متاح')}`);
await call(admin, 'PATCH', `/admin/stores/${sahara.id}`, { status: 'active' });
const backRes = await fetch('http://localhost:3000/ar/s/sahara');
out('reactivated store page', `${backRes.status} hasHero=${(await backRes.text()).includes('sahara')}`);

console.log('E2E_OK');
