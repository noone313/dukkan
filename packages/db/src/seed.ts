import { config } from 'dotenv';
import { createHash } from 'node:crypto';
import { hash } from '@node-rs/argon2';
import { createDb } from './client';
import * as s from './schema';

config({ path: '../../../.env' });
config();

const url = process.env.DATABASE_URL ?? 'postgres://dukkan:dukkan@localhost:5433/dukkan';
const { db, client } = createDb(url);

const daysAgo = (n: number, h = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(9 + h, 15, 0, 0);
  return d;
};
// Curated Unsplash photography keeps the demos looking like real brand sites.
const UNSPLASH = {
  perfume: ['1523293182086-7651a899d37f', '1594035910387-fea47794261f', '1588405748880-12d1d2a59f75'],
  skincare: ['1556228578-8c89e6adf883', '1608248543803-ba4f8c70ae0b', '1608248543803-ba4f8c70ae0b'],
  cosmetics: ['1596462502278-27bfdc403348', '1512496015851-a90fb38ba796'],
  interior: ['1616486338812-3dadae4b4ace', '1586023492125-27b2c045efd7'],
  ceramic: ['1578749556568-bc2c40e68b61', '1565193566173-7a0ee3dbe261'],
  candle: ['1603006905003-be475563bc59', '1616486338812-3dadae4b4ace'],
  linen: ['1584100936595-c0654b55a2e2', '1522771739844-6a9f6d5f14af'],
  books: ['1544947950-fa07a98d237f', '1512820790803-83ca734da794'],
  office: ['1497366216548-37526070297c', '1497215728101-856f4ea42174'],
  fashion: ['1523170335258-f5ed11844a49', '1548036328-c9fa89d128fa'],
  leather: ['1553062407-98eeb64c6a62', '1590874103328-eac38a683ce7'],
  coffee: ['1495474472287-4d71bcdd2085', '1447933601403-0c6688de566e'],
  flowers: ['1490750967868-88aa4486c946', '1526047932273-341f2a7631f9'],
  editorial: ['1483985988355-763728e1935b', '1441986300917-64674bd600d8'],
  electronics: ['curated-1', 'curated-2', 'curated-3', 'curated-4', 'curated-5', 'curated-6'],
  tools: ['curated-1', 'curated-2', 'curated-3'],
} as const;

type PhotoSet = keyof typeof UNSPLASH;

function photoSetFor(seed: string): PhotoSet {
  const s = seed.toLowerCase();
  if (/watt-hero|market-hero/.test(s)) return 'electronics';
  if (/perfume-hero|hero-perfume/.test(s)) return 'perfume';
  if (/linen-hero|sahara-hero/.test(s)) return 'interior';
  if (/noir-hero|maison-hero/.test(s)) return 'leather';
  if (/books|book-hero|noor-hero/.test(s)) return 'books';
  if (/decor|interior|homeware/.test(s)) return 'interior';
  if (/candle/.test(s)) return 'candle';
  if (/basket|rattan|vase|ceramic|plate|cup|pottery|bowl|dinner/.test(s)) return 'ceramic';
  if (/rug|runner/.test(s)) return 'interior';
  if (/linen|cushion|bedspread|throw|blanket|textile/.test(s)) return 'linen';
  if (/(headphone|earbud|speaker|keyboard|monitor|laptop|computer|hub|charger|camera|smart|lamp|audio)/.test(s)) return 'electronics';
  if (/(drill|screwdriver|toolbox|wrench|measure|laser|tool)/.test(s)) return 'tools';
  if (/office|desk|stationery|pen/.test(s)) return 'office';
  if (/leather|tote|bag|duffel|card-holder|scarf|handbag/.test(s)) return 'leather';
  if (/watch|timepiece|bracelet|sunglass|eyewear|aviator|oval/.test(s)) return 'fashion';
  if (/coffee|kitchen|board/.test(s)) return 'coffee';
  if (/perfume|oud|musk|edp|parfum|scent|cologne/.test(s)) return 'perfume';
  if (/skin|serum|argan|soap|wash|cream|moist|oil/.test(s)) return 'skincare';
  if (/cosmetic|makeup|lip/.test(s)) return 'cosmetics';
  if (/flower|bouquet|botanic/.test(s)) return 'flowers';
  if (/cat-/.test(s)) return 'editorial';
  return 'editorial';
}

function hashOf(seed: string): number {
  return createHash('sha1').update(seed).digest().readUInt32BE(0);
}

const PHOTO_INDEX: Record<string, number> = {
  perfumes: 2,
  skincare: 1,
  accessories: 1,
  decor: 1,
  kitchen: 1,
  textiles: 1,
  leather: 1,
  timepieces: 1,
  eyewear: 2,
  audio: 1,
  computers: 3,
  tools: 1,
  'smart-home': 4,
  'studio-headphones': 1,
  'wireless-earbuds': 6,
  'desk-speaker': 2,
  'mech-keyboard': 3,
  'ultrawide-monitor': 3,
  'usb-c-hub': 3,
  'laptop-stand': 3,
  'cordless-drill': 2,
  'precision-screwdriver-set': 1,
  'steel-toolbox': 3,
  'laser-measure': 1,
  'smart-lamp': 4,
  'security-camera': 5,
};

const img = (seed: string) => {
  const set = photoSetFor(seed);
  const count = UNSPLASH[set].length;
  const index = PHOTO_INDEX[seed] ?? (hashOf(seed) % count) + 1;
  return `/demo/${set}-${index}.jpg`;
};
const imgWide = img;
const imgAlt = (seed: string, primary: string) => {
  const set = photoSetFor(seed);
  const count = UNSPLASH[set].length;
  const primaryIdx = primary.match(/-(\d+)\.jpg$/)?.[1] ?? '0';
  let index = (hashOf(`${seed}-alt`) % count) + 1;
  if (String(index) === primaryIdx) index = (index % count) + 1;
  return `/demo/${set}-${index}.jpg`;
};
const money = (n: number) => n.toFixed(2);
const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

async function main() {
  console.log('⟳ Truncating tables…');
  await client.unsafe(`TRUNCATE TABLE
    order_events, order_items, shipments, payments, orders,
    cart_items, carts, customer_addresses, customers,
    api_keys, audit_log, media, product_variants, products, categories,
    coupons, pages, shipping_methods, payment_methods,
    store_settings, store_members, stores, password_reset_tokens, users
    CASCADE`);

  console.log('⟳ Users…');
  const [adminHash = null!, merchantHash = null!, staffHash = null!, customerHash = null!] = await Promise.all([
    hash('Admin@1234'),
    hash('Merchant@1234'),
    hash('Staff@1234'),
    hash('Customer@1234'),
  ]);

  const [admin = null!] = await db
    .insert(s.users)
    .values({
      email: 'admin@dukkan.dev',
      name: 'Platform Admin',
      passwordHash: adminHash,
      isSuperAdmin: true,
    })
    .returning({ id: s.users.id });

  const [layla = null!] = await db
    .insert(s.users)
    .values({ email: 'owner@aura.dev', name: 'Layla Hassan', passwordHash: merchantHash })
    .returning({ id: s.users.id });
  const [omar = null!] = await db
    .insert(s.users)
    .values({ email: 'staff@aura.dev', name: 'Omar Saleh', passwordHash: staffHash })
    .returning({ id: s.users.id });
  const [yousef = null!] = await db
    .insert(s.users)
    .values({ email: 'owner@sahara.dev', name: 'Yousef Karim', passwordHash: merchantHash })
    .returning({ id: s.users.id });
  const [noorOwner = null!] = await db
    .insert(s.users)
    .values({ email: 'owner@noor.dev', name: 'Noor Abbas', passwordHash: merchantHash })
    .returning({ id: s.users.id });
  const [maisonOwner = null!] = await db
    .insert(s.users)
    .values({ email: 'owner@maison.dev', name: 'Rania Kareem', passwordHash: merchantHash })
    .returning({ id: s.users.id });
  const [wattOwner = null!] = await db
    .insert(s.users)
    .values({ email: 'owner@watt.dev', name: 'Dilan Ahmed', passwordHash: merchantHash })
    .returning({ id: s.users.id });

  console.log('⟳ Stores…');
  const [aura = null!] = await db
    .insert(s.stores)
    .values({
      slug: 'aura',
      name: 'Aura أورا',
      status: 'active',
      plan: 'pro',
      currency: 'IQD',
      defaultLocale: 'ar',
      contactEmail: 'hello@aura.dev',
      contactPhone: '+964 770 000 0000',
    })
    .returning({ id: s.stores.id });
  const [sahara = null!] = await db
    .insert(s.stores)
    .values({
      slug: 'sahara',
      name: 'Sahara Home صحارى',
      status: 'active',
      plan: 'free',
      currency: 'USD',
      defaultLocale: 'ar',
      contactEmail: 'hello@sahara.dev',
      contactPhone: '+964 771 111 1111',
    })
    .returning({ id: s.stores.id });
  const [noor = null!] = await db
    .insert(s.stores)
    .values({
      slug: 'noor',
      name: 'Noor Books نور',
      status: 'pending',
      plan: 'free',
      currency: 'IQD',
      defaultLocale: 'ar',
      contactEmail: 'hello@noor.dev',
    })
    .returning({ id: s.stores.id });
  const [maison = null!] = await db
    .insert(s.stores)
    .values({
      slug: 'maison',
      name: 'Maison Noir ميزون نوار',
      status: 'active',
      plan: 'pro',
      currency: 'USD',
      defaultLocale: 'en',
      contactEmail: 'hello@maison.dev',
      contactPhone: '+971 50 000 0000',
    })
    .returning({ id: s.stores.id });

  const [watt = null!] = await db
    .insert(s.stores)
    .values({
      slug: 'watt',
      name: 'Watt واط',
      status: 'active',
      plan: 'pro',
      currency: 'USD',
      defaultLocale: 'en',
      contactEmail: 'hello@watt.dev',
      contactPhone: '+964 780 222 2222',
    })
    .returning({ id: s.stores.id });

  await db.insert(s.storeMembers).values([
    { storeId: aura.id, userId: layla.id, role: 'merchant_owner' },
    { storeId: aura.id, userId: omar.id, role: 'merchant_staff' },
    { storeId: sahara.id, userId: yousef.id, role: 'merchant_owner' },
    { storeId: noor.id, userId: noorOwner.id, role: 'merchant_owner' },
    { storeId: maison.id, userId: maisonOwner.id, role: 'merchant_owner' },
    { storeId: watt.id, userId: wattOwner.id, role: 'merchant_owner' },
  ]);

  await db.insert(s.storeSettings).values([
    {
      storeId: aura.id,
      theme: 'journal',
      primaryColor: '#343d33',
      accentColor: '#7c4034',
      radiusStyle: 'soft',
      motionLevel: 'full',
      fontAr: 'readex',
      fontEn: 'inter',
      heroTitleAr: 'طقوس جمال تُروى بهدوء',
      heroTitleEn: 'Beauty rituals, told quietly',
      heroSubtitleAr: 'عطور ومستحضرات عناية مختارة بعناية، من بغداد إلى بابك.',
      heroSubtitleEn: 'Perfumes and skincare chosen with intention, from Baghdad to your door.',
      heroImageUrl: imgWide('perfume-hero'),
      announcementAr: 'توصيل مجاني للطلبات فوق 100,000 د.ع — تغليف هدايا مجاني',
      announcementEn: 'Free delivery over IQD 100,000 — complimentary gift wrapping',
      metaTitleAr: 'أورا أتيليه — عطور وعناية',
      metaTitleEn: 'Aura Atelier — Perfume & Skincare',
    },
    {
      storeId: sahara.id,
      theme: 'gallery',
      primaryColor: '#3a3936',
      accentColor: '#96593f',
      radiusStyle: 'sharp',
      motionLevel: 'full',
      fontAr: 'notoNaskh',
      fontEn: 'inter',
      heroTitleAr: 'لمسات دافئة تُشبه بيتك',
      heroTitleEn: 'Warm touches that feel like home',
      heroSubtitleAr: 'قطع يدوية من ورش صغيرة — أقمشة وخزف وشموع تُصنع لتبقى.',
      heroSubtitleEn: 'Handmade pieces from small studios — textiles, ceramics, candles made to last.',
      heroImageUrl: imgWide('sahara-hero-linen'),
      announcementAr: 'شحن مجاني للطلبات فوق 50$ — إرجاع خلال 14 يوماً',
      announcementEn: 'Free shipping over $50 — 14-day returns',
      metaTitleAr: 'صحارى هوم — ديكور طبيعي',
      metaTitleEn: 'Sahara Home — Natural Homeware',
    },
    {
      storeId: noor.id,
      theme: 'journal',
      primaryColor: '#343d33',
      accentColor: '#7c4034',
      radiusStyle: 'soft',
      motionLevel: 'reduced',
      fontAr: 'readex',
      fontEn: 'manrope',
      heroTitleAr: 'كتب مختارة بعقل وذوق',
      heroTitleEn: 'Books chosen with care',
      heroSubtitleAr: 'مكتبة عراقية مستقلة — توصيل سريع وضمان الأصالة.',
      heroSubtitleEn: 'An independent Iraqi bookshop — fast delivery, guaranteed editions.',
      heroImageUrl: imgWide('noor-hero-books'),
      announcementAr: 'خصم 10% على أول طلب — كود WELCOME10',
      announcementEn: '10% off your first order — code WELCOME10',
      metaTitleAr: 'نور بوكس — كتب',
      metaTitleEn: 'Noor Books',
    },
    {
      storeId: maison.id,
      theme: 'meridian',
      primaryColor: '#1d3557',
      accentColor: '#9c7c46',
      radiusStyle: 'soft',
      motionLevel: 'full',
      fontAr: 'plex',
      fontEn: 'manrope',
      heroTitleAr: 'هدوء الفخامة في اللغة',
      heroTitleEn: 'The quiet language of luxury',
      heroSubtitleAr: 'قطع جلدية وساعات مختارة، بإصدارات محدودة لكل موسم.',
      heroSubtitleEn: 'Leather goods and timepieces, released in limited seasonal editions.',
      heroImageUrl: imgWide('maison-hero'),
      announcementAr: 'إصدار الشتاء متوفر الآن بكميات محدودة',
      announcementEn: 'The winter edition is available in limited quantities',
      metaTitleAr: 'ميزون نوار — فخامة هادئة',
      metaTitleEn: 'Maison Noir — Quiet Luxury',
    },
    {
      storeId: watt.id,
      theme: 'market',
      primaryColor: '#1f4f4a',
      accentColor: '#8a5d28',
      radiusStyle: 'sharp',
      motionLevel: 'reduced',
      fontAr: 'plex',
      fontEn: 'manrope',
      heroTitleAr: 'تقنية وأدوات تُنجز العمل',
      heroTitleEn: 'Technology and tools that get it done',
      heroSubtitleAr: 'سماعات، حواسيب، وعدد منزلية مختارة بعناية — أسعار واضحة وضمان سنة.',
      heroSubtitleEn: 'Audio, computing and tools chosen with care — clear pricing and a one-year warranty.',
      heroImageUrl: imgWide('watt-hero'),
      announcementAr: 'شحن مجاني فوق 200$ — خصم 10% على الأدوات بكود TOOLS10',
      announcementEn: 'Free shipping over $200 — 10% off tools with TOOLS10',
      metaTitleAr: 'واط — إلكترونيات وأدوات',
      metaTitleEn: 'Watt — Electronics & Tools',
    },
  ]);

  console.log('⟳ Categories…');
  const cat = async (
    storeId: string,
    parentId: string | null,
    slug: string,
    nameAr: string,
    nameEn: string,
    sortOrder: number,
  ) => {
    const [row = null!] = await db
      .insert(s.categories)
      .values({ storeId, parentId, slug, nameAr, nameEn, sortOrder, imageUrl: img(slug) })
      .returning({ id: s.categories.id });
    return row.id;
  };

  const auraPerfumes = await cat(aura.id, null, 'perfumes', 'العطور', 'Perfumes', 1);
  const auraWomen = await cat(aura.id, auraPerfumes, 'women-perfumes', 'عطور نسائية', 'Women', 1);
  const auraMen = await cat(aura.id, auraPerfumes, 'men-perfumes', 'عطور رجالية', 'Men', 2);
  const auraSkincare = await cat(aura.id, null, 'skincare', 'العناية بالبشرة', 'Skincare', 2);
  const auraAccessories = await cat(aura.id, null, 'accessories', 'الإكسسوارات', 'Accessories', 3);

  const saharaDecor = await cat(sahara.id, null, 'decor', 'ديكور المنزل', 'Home Decor', 1);
  const saharaCandles = await cat(sahara.id, saharaDecor, 'candles', 'الشموع', 'Candles', 1);
  const saharaCushions = await cat(sahara.id, saharaDecor, 'cushions', 'الوسائد', 'Cushions', 2);
  const saharaKitchen = await cat(sahara.id, null, 'kitchen', 'المطبخ', 'Kitchen', 2);
  const saharaTextiles = await cat(sahara.id, null, 'textiles', 'المنسوجات', 'Textiles', 3);

  const maisonLeather = await cat(maison.id, null, 'leather', 'الجلود', 'Leather Goods', 1);
  const maisonTime = await cat(maison.id, null, 'timepieces', 'الساعات', 'Timepieces', 2);
  const maisonEyewear = await cat(maison.id, null, 'eyewear', 'النظارات', 'Eyewear', 3);

  const wattAudio = await cat(watt.id, null, 'audio', 'الصوتيات', 'Audio', 1);
  const wattComputers = await cat(watt.id, null, 'computers', 'الحاسوب', 'Computers', 2);
  const wattTools = await cat(watt.id, null, 'tools', 'العدد والأدوات', 'Tools', 3);
  const wattSmart = await cat(watt.id, null, 'smart-home', 'المنزل الذكي', 'Smart Home', 4);

  console.log('⟳ Products…');
  interface P {
    c: string | null;
    slug: string;
    ar: string;
    en: string;
    price: number;
    sale?: number;
    stock: number;
    featured?: boolean;
    descAr: string;
    descEn: string;
    seed: string;
    variants?: { ar: string; en: string; price?: number; stock: number }[];
  }

  const auraProducts: P[] = [
    { c: auraWomen, slug: 'aura-gold-edp', ar: 'عطر أورا الذهبي', en: 'Aura Gold Eau de Parfum', price: 95000, sale: 75000, stock: 24, featured: true, descAr: 'عطر شرقي زهري بلمسات العنبر والفانيلا. يدوم طويلًا ويناسب المناسبات المسائية.', descEn: 'An oriental floral with amber and vanilla notes. Long-lasting, made for evenings.', seed: 'aura-p1' },
    { c: auraMen, slug: 'aura-noir-edp', ar: 'عطر أورا نوار', en: 'Aura Noir Eau de Parfum', price: 110000, stock: 18, featured: true, descAr: 'عود وخشب الصندل مع لمسة من التوابل الدافئة.', descEn: 'Oud and sandalwood grounded by warm spices.', seed: 'aura-p2' },
    { c: auraWomen, slug: 'deer-musk-oil', ar: 'مسك الغزال', en: 'Deer Musk Oil', price: 45000, sale: 38000, stock: 40, descAr: 'مسك ناعم بتركيبة زيتية خفيفة تدوم ساعات.', descEn: 'A soft musk in a light oil base that lasts for hours.', seed: 'aura-p3' },
    { c: auraMen, slug: 'cambodian-oud', ar: 'عود كمبودي فاخر', en: 'Cambodian Oud', price: 180000, stock: 8, featured: true, descAr: 'عود كمبودي أصلي معتّق، يأتي بحجمين.', descEn: 'Aged authentic Cambodian oud, available in two sizes.', seed: 'aura-p4', variants: [ { ar: '3 مل', en: '3 ml', stock: 5 }, { ar: '6 مل', en: '6 ml', price: 320000, stock: 3 } ] },
    { c: auraSkincare, slug: 'moroccan-argan-oil', ar: 'زيت الأرغان المغربي', en: 'Moroccan Argan Oil', price: 32000, sale: 28000, stock: 60, descAr: 'زيت أرغان عضوي معصور على البارد للشعر والبشرة.', descEn: 'Cold-pressed organic argan oil for hair and skin.', seed: 'aura-p5' },
    { c: auraSkincare, slug: 'vitamin-c-serum', ar: 'سيروم فيتامين سي', en: 'Vitamin C Serum', price: 42000, stock: 35, featured: true, descAr: 'سيروم مركز 15% لتوحيد لون البشرة.', descEn: 'A concentrated 15% serum for a more even skin tone.', seed: 'aura-p6' },
    { c: auraSkincare, slug: 'night-moisturizer', ar: 'كريم مرطب ليلي', en: 'Night Moisturizer', price: 36000, stock: 50, descAr: 'ترطيب عميق بالهيالورونيك وزنبق الليل.', descEn: 'Deep hydration with hyaluronic acid and moonflower.', seed: 'aura-p7' },
    { c: auraSkincare, slug: 'rose-face-wash', ar: 'غسول وجه بالورد', en: 'Rose Face Wash', price: 22000, stock: 70, descAr: 'غسول لطيف بماء الورد الدمشقي.', descEn: 'A gentle cleanser with Damask rose water.', seed: 'aura-p8' },
    { c: auraAccessories, slug: 'classic-wrist-watch', ar: 'ساعة يد كلاسيكية', en: 'Classic Wrist Watch', price: 165000, sale: 140000, stock: 12, featured: true, descAr: 'ساعة كلاسيكية بعلبة فولاذية وسوار جلد.', descEn: 'A classic watch with a steel case and leather strap.', seed: 'aura-p9', variants: [ { ar: 'سوار جلد', en: 'Leather', stock: 7 }, { ar: 'سوار فولاذي', en: 'Steel', price: 175000, stock: 5 } ] },
    { c: auraAccessories, slug: 'leather-handbag', ar: 'حقيبة جلد طبيعي', en: 'Leather Handbag', price: 120000, stock: 15, descAr: 'حقيبة يدوية من الجلد الطبيعي باللون الكراميلي.', descEn: 'A handcrafted natural-leather bag in caramel.', seed: 'aura-p10' },
    { c: auraAccessories, slug: 'sunglasses-matte', ar: 'نظارات شمسية', en: 'Matte Sunglasses', price: 55000, stock: 30, descAr: 'نظارات بإطار مطفي وحماية UV400.', descEn: 'Matte frame sunglasses with UV400 protection.', seed: 'aura-p11' },
    { c: auraAccessories, slug: 'gold-bracelet', ar: 'سوار ذهبي مطلي', en: 'Gold-Plated Bracelet', price: 65000, stock: 0, descAr: 'سوار مطلي بالذهب عيار 18.', descEn: 'An 18k gold-plated bracelet. Currently sold out.', seed: 'aura-p12' },
    { c: auraPerfumes, slug: 'perfume-gift-set', ar: 'مجموعة هدايا العطور', en: 'Perfume Gift Set', price: 150000, stock: 10, featured: true, descAr: 'ثلاث عينات فاخرة في علبة هدايا أنيقة.', descEn: 'Three premium samples in an elegant gift box.', seed: 'aura-p13' },
    { c: auraSkincare, slug: 'honey-soap', ar: 'صابون طبيعي بالعسل', en: 'Natural Honey Soap', price: 12000, stock: 100, descAr: 'صابون يدي بمكونات طبيعية 100%.', descEn: 'Handmade soap with 100% natural ingredients.', seed: 'aura-p14' },
  ];

  const saharaProducts: P[] = [
    { c: saharaCandles, slug: 'earth-oud-candle', ar: 'شمعة عود أرضي', en: 'Earth Oud Candle', price: 28, sale: 22, stock: 40, featured: true, descAr: 'شمعة صويا بفتيلة قطنية وعبق العود والأرض المبللة.', descEn: 'Soy candle with a cotton wick and oud over wet earth.', seed: 'sahara-p1' },
    { c: saharaCandles, slug: 'lavender-candle', ar: 'شمعة لافندر', en: 'Lavender Candle', price: 24, stock: 55, descAr: 'لافندر فرنسي مهدئ لساعات المساء.', descEn: 'Calming French lavender for unhurried evenings.', seed: 'sahara-p2' },
    { c: saharaCushions, slug: 'linen-cushion', ar: 'وسادة كتان', en: 'Linen Cushion', price: 35, stock: 30, descAr: 'وسادة كتان مغسول مع حشوة أنيقة.', descEn: 'Washed linen cushion with plush filling.', seed: 'sahara-p3' },
    { c: saharaTextiles, slug: 'cotton-bedspread', ar: 'مفرش سرير قطني', en: 'Cotton Bedspread', price: 89, sale: 75, stock: 20, featured: true, descAr: 'قطن منسوج يدويًا بمقاسين.', descEn: 'Handwoven cotton, available in two sizes.', seed: 'sahara-p4', variants: [ { ar: 'مفرد', en: 'Single', stock: 12 }, { ar: 'مزدوج', en: 'Double', price: 109, stock: 8 } ] },
    { c: saharaTextiles, slug: 'small-rug', ar: 'سجادة صغيرة', en: 'Small Rug', price: 120, stock: 12, featured: true, descAr: 'سجادة صوف بنمط هندسي دافئ.', descEn: 'A wool rug with a warm geometric pattern.', seed: 'sahara-p5' },
    { c: saharaKitchen, slug: 'ceramic-serving-set', ar: 'طقم أواني خزفي', en: 'Ceramic Serving Set', price: 65, sale: 54, stock: 25, descAr: 'أطباق خزفية مزججة يدويًا.', descEn: 'Hand-glazed ceramic serving pieces.', seed: 'sahara-p6' },
    { c: saharaKitchen, slug: 'coffee-cups-set', ar: 'أكواب قهوة يدوية (٤)', en: 'Handmade Coffee Cups (4)', price: 39, stock: 45, featured: true, descAr: 'مجموعة من ٤ أكواب فخارية.', descEn: 'A set of four earthy clay cups.', seed: 'sahara-p7' },
    { c: saharaKitchen, slug: 'wooden-cutting-board', ar: 'لوح تقطيع خشبي', en: 'Wooden Cutting Board', price: 29, stock: 38, descAr: 'خشب زان صلب مع تجويف عصارة.', descEn: 'Solid beech wood with a juice groove.', seed: 'sahara-p8' },
    { c: saharaDecor, slug: 'clay-vase', ar: 'مزهرية فخارية', en: 'Clay Vase', price: 48, stock: 16, descAr: 'مزهرية فخارية بلمسة ريفية.', descEn: 'A rustic clay vase for dried stems.', seed: 'sahara-p9' },
    { c: saharaKitchen, slug: 'dinner-plates-6', ar: 'أطباق عشاء (٦ قطع)', en: 'Dinner Plates (6)', price: 55, stock: 22, descAr: 'أطباق حجرية مقاومة للخدش.', descEn: 'Scratch-resistant stoneware plates.', seed: 'sahara-p10' },
    { c: saharaTextiles, slug: 'wool-throw', ar: 'بطانية صوف', en: 'Wool Throw Blanket', price: 95, stock: 10, featured: true, descAr: 'بطانية صوف ناعمة بحاشية منسدلة.', descEn: 'A soft wool throw with a fringed edge.', seed: 'sahara-p11' },
    { c: saharaDecor, slug: 'rattan-basket', ar: 'سلة خيزران', en: 'Rattan Basket', price: 42, stock: 27, descAr: 'سلة منسوجة يدويًا لتخزين الأغراض.', descEn: 'A handwoven basket for everyday storage.', seed: 'sahara-p12' },
  ];

  const maisonProducts: P[] = [
    { c: maisonLeather, slug: 'noir-tote', ar: 'حقيبة توت نوار', en: 'Noir Structured Tote', price: 420, stock: 14, featured: true, descAr: 'حقيبة جلد بقرة مدبوغ نباتياً بحواف مخيطة يدوياً.', descEn: 'Vegetable-tanned calf leather with hand-stitched edges.', seed: 'maison-tote' },
    { c: maisonLeather, slug: 'card-holder', ar: 'حافظة بطاقات جلدية', en: 'Leather Card Holder', price: 95, sale: 78, stock: 40, descAr: 'جلد ناعم بست جيوب، يحمل الاسم الأول بالحفر.', descEn: 'Soft leather with six pockets, monogram optional.', seed: 'maison-card' },
    { c: maisonLeather, slug: 'weekender-duffel', ar: 'حقيبة سفر ويكندر', en: 'Weekender Duffel', price: 780, stock: 6, featured: true, descAr: 'حقيبة سفر كبيرة بجلد خشن وبطانة قطنية.', descEn: 'A large travel duffel in pebbled leather with cotton lining.', seed: 'maison-duffel' },
    { c: maisonTime, slug: 'heritage-watch', ar: 'ساعة التراث', en: 'Heritage Timepiece', price: 1450, stock: 5, featured: true, descAr: 'حركة سويسرية أوتوماتيكية وعلبة فولاذية 38مم.', descEn: 'Swiss automatic movement in a 38 mm steel case.', seed: 'maison-watch' },
    { c: maisonTime, slug: 'moonphase-watch', ar: 'ساعة وجه القمر', en: 'Moonphase Watch', price: 2100, stock: 3, descAr: 'إصدار محدود من 100 قطعة بحزام جلد أليغاتور.', descEn: 'A limited run of 100 with an alligator strap.', seed: 'maison-moon' },
    { c: maisonEyewear, slug: 'noir-aviator', ar: 'نظارة أفياتور نوار', en: 'Noir Aviator', price: 260, stock: 22, descAr: 'إطار معدني رفيع وعدسات مستقطبة.', descEn: 'A slim metal frame with polarized lenses.', seed: 'maison-aviator' },
    { c: maisonEyewear, slug: 'oval-sunglasses', ar: 'نظارة بيضاوية كلاسيكية', en: 'Classic Oval Sunglasses', price: 240, sale: 195, stock: 18, descAr: 'إطار أسيتات يدوي بلمعة خفيفة.', descEn: 'Hand-polished acetate with a subtle sheen.', seed: 'maison-oval' },
    { c: maisonLeather, slug: 'silk-scarf', ar: 'وشاح حرير مطبوع', en: 'Printed Silk Scarf', price: 180, stock: 25, descAr: 'حرير طبيعي 100% بطبعة أرشيفية.', descEn: '100% silk with an archive-inspired print.', seed: 'maison-scarf' },
  ];

  const wattProducts: P[] = [
    { c: wattAudio, slug: 'studio-headphones', ar: 'سماعات استوديو', en: 'Studio Headphones', price: 189, sale: 149, stock: 18, featured: true, descAr: 'سماعات فوق الأذن بعزل صوتي نشط وبطارية 40 ساعة.', descEn: 'Over-ear headphones with active noise cancelling and a 40-hour battery.', seed: 'watt-headphones' },
    { c: wattAudio, slug: 'wireless-earbuds', ar: 'سماعات لاسلكية صغيرة', en: 'Wireless Earbuds', price: 89, stock: 42, featured: true, descAr: 'سماعات لاسلكية مقاومة للماء مع علبة شحن.', descEn: 'Sweat-resistant earbuds with a pocket charging case.', seed: 'watt-earbuds' },
    { c: wattAudio, slug: 'desk-speaker', ar: 'مكبر صوت مكتبي', en: 'Desk Speaker', price: 129, stock: 25, descAr: 'مكبر صوت مكتبي أنيق ببلوتوث 5.3.', descEn: 'A compact desk speaker with Bluetooth 5.3.', seed: 'watt-speaker' },
    { c: wattComputers, slug: 'mech-keyboard', ar: 'لوحة مفاتيح ميكانيكية', en: 'Mechanical Keyboard', price: 119, sale: 99, stock: 30, featured: true, descAr: 'لوحة مفاتيح ميكانيكية بمفاتيح صامتة وإضاءة خلفية.', descEn: 'Hot-swappable mechanical keyboard with silent switches and backlight.', seed: 'watt-keyboard' },
    { c: wattComputers, slug: 'ultrawide-monitor', ar: 'شاشة 27 بوصة', en: '27" Monitor', price: 349, stock: 12, descAr: 'شاشة QHD بدقة 1440p و75 هرتز.', descEn: 'A 27-inch QHD panel at 75 Hz.', seed: 'watt-monitor' },
    { c: wattComputers, slug: 'usb-c-hub', ar: 'موزع USB-C', en: 'USB-C Hub', price: 49, stock: 60, descAr: 'موزع بسبعة منافذ يشمل HDMI وEthernet.', descEn: 'A seven-port hub with HDMI and Ethernet.', seed: 'watt-hub' },
    { c: wattComputers, slug: 'laptop-stand', ar: 'حامل حاسوب ألمنيوم', en: 'Aluminium Laptop Stand', price: 39, stock: 35, descAr: 'حامل ألمنيوم قابل للطي بارتفاعين.', descEn: 'A foldable aluminium stand with two heights.', seed: 'watt-stand' },
    { c: wattTools, slug: 'cordless-drill', ar: 'مثقاب لاسلكي', en: 'Cordless Drill', price: 159, sale: 135, stock: 20, featured: true, descAr: 'مثقاب 18 فولت بعزمين، يأتي ببطارية أو بطاريتين.', descEn: 'An 18 V drill with two torque ranges, one or two batteries.', seed: 'watt-drill', variants: [ { ar: 'بطارية واحدة', en: 'One battery', price: 135, stock: 12 }, { ar: 'بطاريتان', en: 'Two batteries', price: 175, stock: 8 } ] },
    { c: wattTools, slug: 'precision-screwdriver-set', ar: 'طقم مفكات دقيقة', en: 'Precision Screwdriver Set', price: 29, stock: 80, descAr: 'طقم 24 رأسًا مغناطيسيًا للإصلاحات الدقيقة.', descEn: 'A 24-bit magnetic set for fine repairs.', seed: 'watt-screwdriver' },
    { c: wattTools, slug: 'steel-toolbox', ar: 'صندوق عدة فولاذي', en: 'Steel Toolbox', price: 59, stock: 40, descAr: 'صندوق فولاذي بدرجين ومقبض مطاطي.', descEn: 'A two-drawer steel box with a rubber grip handle.', seed: 'watt-toolbox' },
    { c: wattTools, slug: 'laser-measure', ar: 'مقياس مسافة ليزر', en: 'Laser Measure', price: 45, stock: 28, descAr: 'مقياس ليزر حتى 40 مترًا ودقة ملليمتر.', descEn: 'A 40 m laser measure with millimetre accuracy.', seed: 'watt-measure' },
    { c: wattSmart, slug: 'smart-lamp', ar: 'مصباح ذكي', en: 'Smart Lamp', price: 69, stock: 33, featured: true, descAr: 'مصباح مكتبي بدرجات حرارة لونية متعددة وتطبيق.', descEn: 'A desk lamp with tunable white and an app.', seed: 'watt-lamp' },
    { c: wattSmart, slug: 'security-camera', ar: 'كاميرا مراقبة', en: 'Security Camera', price: 99, stock: 22, descAr: 'كاميرا داخلية 2K مع رؤية ليلية.', descEn: 'A 2K indoor camera with night vision.', seed: 'watt-camera' },
  ];

  const insertProducts = async (storeId: string, list: P[], skuPrefix: string) => {
    const rows: { id: string; p: P }[] = [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i]!;
      const [row = null!] = await db
        .insert(s.products)
        .values({
          storeId,
          categoryId: p.c,
          slug: p.slug,
          nameAr: p.ar,
          nameEn: p.en,
          descriptionAr: p.descAr,
          descriptionEn: p.descEn,
          sku: `${skuPrefix}-${String(i + 1).padStart(3, '0')}`,
          price: money(p.price),
          salePrice: p.sale ? money(p.sale) : null,
          stock: p.stock,
          status: 'active',
          isFeatured: p.featured ?? false,
          images: [img(p.slug), imgAlt(p.slug, img(p.slug))],
          seoTitleAr: `${p.ar} | ${p.en}`,
          seoTitleEn: `${p.en}`,
          createdAt: daysAgo(Math.floor(Math.random() * 70)),
        })
        .returning({ id: s.products.id });
      rows.push({ id: row.id, p });
      if (p.variants) {
        await db.insert(s.productVariants).values(
          p.variants.map((v) => ({
            productId: row.id,
            nameAr: v.ar,
            nameEn: v.en,
            sku: `${skuPrefix}-${String(i + 1).padStart(3, '0')}-V${v.ar}`,
            price: v.price ? money(v.price) : null,
            stock: v.stock,
          })),
        );
      }
    }
    return rows;
  };

  const auraRows = await insertProducts(aura.id, auraProducts, 'AUR');
  const saharaRows = await insertProducts(sahara.id, saharaProducts, 'SAH');
  await insertProducts(maison.id, maisonProducts, 'MNR');
  await insertProducts(watt.id, wattProducts, 'WTT');

  console.log('⟳ Customers…');
  const [ali = null!] = await db
    .insert(s.customers)
    .values({ storeId: aura.id, email: 'customer@aura.dev', name: 'Ali Hussein', phone: '+964 770 123 4567', passwordHash: customerHash })
    .returning({ id: s.customers.id });
  const [sara = null!] = await db
    .insert(s.customers)
    .values({ storeId: aura.id, email: 'sara@example.com', name: 'Sara Mahmoud', phone: '+964 771 234 5678' })
    .returning({ id: s.customers.id });
  await db.insert(s.customers).values([
    { storeId: aura.id, email: 'mustafa@example.com', name: 'Mustafa Jabbar', phone: '+964 772 345 6789' },
    { storeId: aura.id, email: 'nora@example.com', name: 'Nora Kareem', phone: '+964 773 456 7890' },
  ]);
  const [hana = null!] = await db
    .insert(s.customers)
    .values({ storeId: sahara.id, email: 'customer@sahara.dev', name: 'Hana Latif', phone: '+964 770 987 6543', passwordHash: customerHash })
    .returning({ id: s.customers.id });
  await db.insert(s.customers).values([
    { storeId: sahara.id, email: 'ziad@example.com', name: 'Ziad Fadel', phone: '+964 771 876 5432' },
    { storeId: sahara.id, email: 'lina@example.com', name: 'Lina Samir', phone: '+964 772 765 4321' },
  ]);
  await db.insert(s.customerAddresses).values([
    { customerId: ali.id, label: 'المنزل', city: 'بغداد', street: 'الكرادة — شارع 62، بناية 12', phone: '+964 770 123 4567', isDefault: true },
    { customerId: hana.id, label: 'المنزل', city: 'بغداد', street: 'الجادرية — محلة 923', phone: '+964 770 987 6543', isDefault: true },
  ]);

  console.log('⟳ Methods & coupons & pages…');
  const auraShipping = await db
    .insert(s.shippingMethods)
    .values([
      { storeId: aura.id, nameAr: 'توصيل بغداد — عادي', nameEn: 'Baghdad Standard', fee: '5000', sortOrder: 1 },
      { storeId: aura.id, nameAr: 'توصيل سريع — نفس اليوم', nameEn: 'Same-Day Express', fee: '10000', sortOrder: 2 },
    ])
    .returning({ id: s.shippingMethods.id, fee: s.shippingMethods.fee });
  const saharaShipping = await db
    .insert(s.shippingMethods)
    .values([
      { storeId: sahara.id, nameAr: 'شحن عادي', nameEn: 'Standard Shipping', fee: '5', sortOrder: 1 },
      { storeId: sahara.id, nameAr: 'شحن سريع', nameEn: 'Express Shipping', fee: '12', sortOrder: 2 },
    ])
    .returning({ id: s.shippingMethods.id, fee: s.shippingMethods.fee });

  await db.insert(s.paymentMethods).values([
    { storeId: aura.id, type: 'card', nameAr: 'بطاقة ائتمان / ماستر', nameEn: 'Credit / Debit Card' },
    { storeId: aura.id, type: 'cod', nameAr: 'الدفع عند الاستلام', nameEn: 'Cash on Delivery' },
    { storeId: sahara.id, type: 'card', nameAr: 'بطاقة ائتمان / ماستر', nameEn: 'Credit / Debit Card' },
    { storeId: sahara.id, type: 'cod', nameAr: 'الدفع عند الاستلام', nameEn: 'Cash on Delivery' },
    { storeId: noor.id, type: 'card', nameAr: 'بطاقة ائتمان / ماستر', nameEn: 'Credit / Debit Card' },
    { storeId: maison.id, type: 'card', nameAr: 'بطاقة ائتمان / ماستر', nameEn: 'Credit / Debit Card' },
    { storeId: maison.id, type: 'cod', nameAr: 'الدفع عند الاستلام', nameEn: 'Cash on Delivery' },
    { storeId: watt.id, type: 'card', nameAr: 'بطاقة ائتمان / ماستر', nameEn: 'Credit / Debit Card' },
    { storeId: watt.id, type: 'cod', nameAr: 'الدفع عند الاستلام', nameEn: 'Cash on Delivery' },
  ]);

  await db.insert(s.shippingMethods).values([
    { storeId: noor.id, nameAr: 'توصيل عادي', nameEn: 'Standard Delivery', fee: '5000', sortOrder: 1 },
    { storeId: maison.id, nameAr: 'شحن عالمي — 5 أيام', nameEn: 'Worldwide Express — 5 days', fee: '25', sortOrder: 1 },
    { storeId: maison.id, nameAr: 'توصيل خليجي سريع', nameEn: 'Gulf Same-Week', fee: '12', sortOrder: 2 },
    { storeId: watt.id, nameAr: 'شحن قياسي — 3 أيام', nameEn: 'Standard — 3 days', fee: '12', sortOrder: 1 },
    { storeId: watt.id, nameAr: 'شحن سريع — اليوم التالي', nameEn: 'Next-day Express', fee: '25', sortOrder: 2 },
  ]);

  await db.insert(s.coupons).values([
    { storeId: aura.id, code: 'WELCOME10', type: 'percent', value: '10', minSubtotal: '20000', maxUses: 100, usedCount: 4 },
    { storeId: aura.id, code: 'SAVE5K', type: 'fixed', value: '5000', minSubtotal: '50000', maxUses: 50, usedCount: 2 },
    { storeId: sahara.id, code: 'SAVE5', type: 'fixed', value: '5', minSubtotal: '30', maxUses: null, usedCount: 1 },
    { storeId: watt.id, code: 'TOOLS10', type: 'percent', value: '10', minSubtotal: '50', maxUses: 200, usedCount: 7 },
  ]);

  await db.insert(s.pages).values([
    { storeId: aura.id, slug: 'about', titleAr: 'من نحن', titleEn: 'About Us', bodyAr: '<p>أورا متجر عراقي متخصص بالعطور والعناية، تأسس عام 2021 في بغداد.</p>', bodyEn: '<p>Aura is an Iraqi perfume and skincare store, founded in Baghdad in 2021.</p>' },
    { storeId: aura.id, slug: 'shipping-returns', titleAr: 'الشحن والاسترجاع', titleEn: 'Shipping & Returns', bodyAr: '<p>التوصيل داخل بغداد خلال 1–3 أيام عمل. الاسترجاع متاح خلال 7 أيام للعطور المغلقة.</p>', bodyEn: '<p>Baghdad delivery within 1–3 business days. Returns within 7 days on sealed perfumes.</p>' },
    { storeId: aura.id, slug: 'contact', titleAr: 'اتصل بنا', titleEn: 'Contact', bodyAr: '<p>واتساب: 0770 000 0000 — البريد: hello@aura.dev</p>', bodyEn: '<p>WhatsApp: 0770 000 0000 — Email: hello@aura.dev</p>' },
    { storeId: sahara.id, slug: 'about', titleAr: 'قصتنا', titleEn: 'Our Story', bodyAr: '<p>صحارى هوم تصنع قطعًا منزلية يدوية بكميات محدودة.</p>', bodyEn: '<p>Sahara Home crafts handmade homeware in limited runs.</p>' },
    { storeId: sahara.id, slug: 'shipping-returns', titleAr: 'الشحن والاسترجاع', titleEn: 'Shipping & Returns', bodyAr: '<p>شحن خلال 2–5 أيام. الاسترجاع خلال 14 يومًا.</p>', bodyEn: '<p>Ships in 2–5 days. Returns within 14 days.</p>' },
    { storeId: maison.id, slug: 'about', titleAr: 'قصة الدار', titleEn: 'The House', bodyAr: '<p>ميزون نوار دار قطع جلدية وساعات، تأسست على فكرة أن الفخامة هادئة.</p>', bodyEn: '<p>Maison Noir is a house of leather goods and timepieces founded on the idea that luxury is quiet.</p>' },
    { storeId: maison.id, slug: 'shipping-returns', titleAr: 'الشحن والاسترجاع', titleEn: 'Shipping & Returns', bodyAr: '<p>شحن عالمي مؤمّن خلال 5 أيام عمل، وإرجاع خلال 30 يوماً.</p>', bodyEn: '<p>Insured worldwide shipping in 5 business days; returns within 30 days.</p>' },
    { storeId: watt.id, slug: 'about', titleAr: 'من نحن', titleEn: 'About Us', bodyAr: '<p>واط متجر إلكترونيات وأدوات، نختار القطع التي تدوم ونضمنها لسنة كاملة.</p>', bodyEn: '<p>Watt is an electronics and tools store. We pick gear that lasts and back it for a full year.</p>' },
    { storeId: watt.id, slug: 'shipping-returns', titleAr: 'الشحن والإرجاع', titleEn: 'Shipping & Returns', bodyAr: '<p>شحن خلال 1–3 أيام عمل. إرجاع خلال 14 يومًا للقطع غير المستخدمة.</p>', bodyEn: '<p>Ships in 1–3 business days. Returns within 14 days on unused items.</p>' },
    { storeId: watt.id, slug: 'contact', titleAr: 'اتصل بنا', titleEn: 'Contact', bodyAr: '<p>واتساب: 0780 222 2222 — البريد: hello@watt.dev</p>', bodyEn: '<p>WhatsApp: 0780 222 2222 — Email: hello@watt.dev</p>' },
  ]);

  console.log('⟳ Orders…');

  interface OItem {
    productId: string;
    nameAr: string;
    nameEn: string;
    sku: string;
    unitPrice: number;
    qty: number;
  }

  const makeOrder = async (opts: {
    storeId: string;
    number: number;
    trackingCode?: string;
    email: string;
    phone: string;
    name: string;
    customerId: string | null;
    items: OItem[];
    fee: number;
    status: 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
    paymentMethod: 'card' | 'cod';
    days: number;
    couponCode?: string;
    discount?: number;
  }) => {
    const subtotal = opts.items.reduce((sum, it) => sum + it.unitPrice * it.qty, 0);
    const discount = opts.discount ?? 0;
    const total = Math.max(0, subtotal - discount) + opts.fee;
    const paymentStatus =
      opts.status === 'cancelled' ? 'failed' : opts.paymentMethod === 'cod' ? (opts.status === 'delivered' ? 'paid' : 'pending') : opts.status === 'pending' ? 'pending' : 'paid';

    const [order = null!] = await db
      .insert(s.orders)
      .values({
        storeId: opts.storeId,
        number: opts.number,
        trackingCode: opts.trackingCode ?? `DUK-${opts.number}`,
        customerId: opts.customerId,
        email: opts.email,
        phone: opts.phone,
        shippingName: opts.name,
        address: { city: 'بغداد', street: 'الكرادة — شارع 62' },
        status: opts.status,
        paymentMethod: opts.paymentMethod,
        paymentStatus,
        subtotal: money(subtotal),
        discount: money(discount),
        shippingFee: money(opts.fee),
        total: money(total),
        currency: opts.storeId === aura.id ? 'IQD' : 'USD',
        couponCode: opts.couponCode ?? null,
        createdAt: daysAgo(opts.days),
        updatedAt: daysAgo(Math.max(0, opts.days - 1)),
      })
      .returning({ id: s.orders.id });

    await db.insert(s.orderItems).values(
      opts.items.map((it) => ({
        orderId: order.id,
        productId: it.productId,
        nameAr: it.nameAr,
        nameEn: it.nameEn,
        sku: it.sku,
        unitPrice: money(it.unitPrice),
        qty: it.qty,
        total: money(it.unitPrice * it.qty),
      })),
    );

    const chain: string[] = ['pending'];
    if (['paid', 'processing', 'shipped', 'delivered', 'refunded'].includes(opts.status)) chain.push('paid');
    if (['processing', 'shipped', 'delivered'].includes(opts.status)) chain.push('processing');
    if (['shipped', 'delivered'].includes(opts.status)) chain.push('shipped');
    if (opts.status === 'delivered') chain.push('delivered');
    if (opts.status === 'cancelled') chain.push('cancelled');
    if (opts.status === 'refunded') chain.push('refunded');

    await db.insert(s.orderEvents).values(
      chain.map((type, idx) => ({
        orderId: order.id,
        type,
        message: `status:${type}`,
        actor: idx === 0 ? 'customer' : 'merchant',
        createdAt: daysAgo(Math.max(0, opts.days - idx * 0.2)),
      })),
    );

    await db.insert(s.payments).values({
      orderId: order.id,
      provider: opts.paymentMethod === 'card' ? 'mock_card' : 'cod',
      status: paymentStatus === 'paid' ? 'captured' : opts.status === 'cancelled' ? 'failed' : 'pending',
      amount: money(total),
      reference: opts.paymentMethod === 'card' ? `SIM-${opts.number}-${Date.now() % 10000}` : '',
    });

    if (opts.status === 'shipped' || opts.status === 'delivered') {
      await db.insert(s.shipments).values({
        orderId: order.id,
        carrier: 'Dukkan Express',
        trackingNumber: `TRK-${opts.number}-${opts.days}`,
        status: opts.status === 'delivered' ? 'delivered' : 'shipped',
      });
    }
    return order.id;
  };

  const ap = (i: number, qty = 1, unit?: number) => {
    const row = auraRows[i]!;
    return { productId: row.id, nameAr: row.p.ar, nameEn: row.p.en, sku: `AUR-${String(i + 1).padStart(3, '0')}`, unitPrice: unit ?? row.p.sale ?? row.p.price, qty };
  };
  const sp = (i: number, qty = 1, unit?: number) => {
    const row = saharaRows[i]!;
    return { productId: row.id, nameAr: row.p.ar, nameEn: row.p.en, sku: `SAH-${String(i + 1).padStart(3, '0')}`, unitPrice: unit ?? row.p.sale ?? row.p.price, qty };
  };

  const standardFee = Number(auraShipping[0]!.fee);
  const saharaFee = Number(saharaShipping[0]!.fee);

  let n = 1001;
  await makeOrder({ storeId: aura.id, number: n++, email: 'nora@example.com', phone: '+964 773 456 7890', name: 'Nora Kareem', customerId: null, items: [ap(4, 2), ap(13, 1)], fee: standardFee, status: 'delivered', paymentMethod: 'card', days: 52 });
  await makeOrder({ storeId: aura.id, number: n++, email: 'sara@example.com', phone: '+964 771 234 5678', name: 'Sara Mahmoud', customerId: sara.id, items: [ap(0, 1), ap(1, 1)], fee: standardFee, status: 'delivered', paymentMethod: 'card', days: 44, couponCode: 'WELCOME10', discount: 20500 });
  await makeOrder({ storeId: aura.id, number: n++, email: 'customer@aura.dev', phone: '+964 770 123 4567', name: 'Ali Hussein', customerId: ali.id, items: [ap(5, 1)], fee: standardFee, status: 'delivered', paymentMethod: 'cod', days: 35 });
  await makeOrder({ storeId: aura.id, number: n++, email: 'customer@aura.dev', phone: '+964 770 123 4567', name: 'Ali Hussein', customerId: ali.id, items: [ap(3, 1, 320000), ap(9, 1)], fee: 10000, status: 'shipped', paymentMethod: 'card', days: 8 });
  await makeOrder({ storeId: aura.id, number: n++, email: 'mustafa@example.com', phone: '+964 772 345 6789', name: 'Mustafa Jabbar', customerId: null, items: [ap(2, 3)], fee: standardFee, status: 'processing', paymentMethod: 'card', days: 5 });
  await makeOrder({ storeId: aura.id, number: n++, email: 'sara@example.com', phone: '+964 771 234 5678', name: 'Sara Mahmoud', customerId: sara.id, items: [ap(6, 1), ap(7, 2)], fee: standardFee, status: 'processing', paymentMethod: 'cod', days: 3 });
  await makeOrder({ storeId: aura.id, number: n++, email: 'nora@example.com', phone: '+964 773 456 7890', name: 'Nora Kareem', customerId: null, items: [ap(12, 1)], fee: standardFee, status: 'paid', paymentMethod: 'card', days: 2 });
  await makeOrder({ storeId: aura.id, number: n++, email: 'customer@aura.dev', phone: '+964 770 123 4567', name: 'Ali Hussein', customerId: ali.id, items: [ap(8, 1, 140000)], fee: 10000, status: 'paid', paymentMethod: 'card', days: 1, couponCode: 'SAVE5K', discount: 5000 });
  await makeOrder({ storeId: aura.id, number: n++, email: 'mustafa@example.com', phone: '+964 772 345 6789', name: 'Mustafa Jabbar', customerId: null, items: [ap(10, 1)], fee: standardFee, status: 'pending', paymentMethod: 'cod', days: 0 });
  await makeOrder({ storeId: aura.id, number: n++, email: 'sara@example.com', phone: '+964 771 234 5678', name: 'Sara Mahmoud', customerId: sara.id, items: [ap(11, 1)], fee: standardFee, status: 'cancelled', paymentMethod: 'card', days: 20 });

  let m = 2001;
  await makeOrder({ storeId: sahara.id, number: m++, email: 'customer@sahara.dev', phone: '+964 770 987 6543', name: 'Hana Latif', customerId: hana.id, items: [sp(0, 2), sp(6, 1)], fee: saharaFee, status: 'delivered', paymentMethod: 'card', days: 48 });
  await makeOrder({ storeId: sahara.id, number: m++, email: 'ziad@example.com', phone: '+964 771 876 5432', name: 'Ziad Fadel', customerId: null, items: [sp(3, 1, 75)], fee: saharaFee, status: 'delivered', paymentMethod: 'card', days: 30 });
  await makeOrder({ storeId: sahara.id, number: m++, email: 'lina@example.com', phone: '+964 772 765 4321', name: 'Lina Samir', customerId: null, items: [sp(4, 1)], fee: saharaFee, status: 'shipped', paymentMethod: 'cod', days: 6 });
  await makeOrder({ storeId: sahara.id, number: m++, email: 'customer@sahara.dev', phone: '+964 770 987 6543', name: 'Hana Latif', customerId: hana.id, items: [sp(10, 1), sp(1, 1)], fee: saharaFee, status: 'processing', paymentMethod: 'card', days: 4 });
  await makeOrder({ storeId: sahara.id, number: m++, email: 'ziad@example.com', phone: '+964 771 876 5432', name: 'Ziad Fadel', customerId: null, items: [sp(5, 1, 54)], fee: saharaFee, status: 'paid', paymentMethod: 'card', days: 2 });
  await makeOrder({ storeId: sahara.id, number: m++, email: 'lina@example.com', phone: '+964 772 765 4321', name: 'Lina Samir', customerId: null, items: [sp(8, 2)], fee: saharaFee, status: 'pending', paymentMethod: 'cod', days: 0 });

  console.log('⟳ Platform extras…');
  await db.insert(s.auditLog).values([
    { storeId: aura.id, actorId: admin.id, actorEmail: 'admin@dukkan.dev', action: 'store.approved', entity: 'store', entityId: aura.id, meta: {} },
    { storeId: sahara.id, actorId: admin.id, actorEmail: 'admin@dukkan.dev', action: 'store.approved', entity: 'store', entityId: sahara.id, meta: {} },
    { storeId: aura.id, actorId: layla.id, actorEmail: 'owner@aura.dev', action: 'product.created', entity: 'product', entityId: 'seed', meta: { name: 'Aura Gold EDP' } },
    { storeId: aura.id, actorId: omar.id, actorEmail: 'staff@aura.dev', action: 'order.status_changed', entity: 'order', entityId: 'seed', meta: { to: 'shipped' } },
    { storeId: null, actorId: admin.id, actorEmail: 'admin@dukkan.dev', action: 'plan.changed', entity: 'store', entityId: aura.id, meta: { plan: 'pro' } },
  ]);

  const rawAuraKey = 'dk_live_aura_demo_key_123456';
  const rawSaharaKey = 'dk_live_sahara_demo_key_654321';
  await db.insert(s.apiKeys).values([
    { storeId: aura.id, name: 'Demo key', keyHash: sha256(rawAuraKey), prefix: 'dk_live_aura' },
    { storeId: sahara.id, name: 'Demo key', keyHash: sha256(rawSaharaKey), prefix: 'dk_live_sahara' },
  ]);

  console.log('\n✅ Seed complete.');
  console.log('   Super admin : admin@dukkan.dev / Admin@1234');
  console.log('   Aura owner  : owner@aura.dev / Merchant@1234  (staff: staff@aura.dev / Staff@1234)');
  console.log('   Sahara owner: owner@sahara.dev / Merchant@1234');
  console.log('   Watt owner  : owner@watt.dev / Merchant@1234');
  console.log('   Customer    : customer@aura.dev / Customer@1234 (also customer@sahara.dev)');
  console.log('   Pending store for approval: owner@noor.dev / Merchant@1234');
  console.log('   Public API keys: aura => dk_live_aura_demo_key_123456 | sahara => dk_live_sahara_demo_key_654321');

  await client.end();
}

main().catch(async (err) => {
  console.error(err);
  await client.end();
  process.exit(1);
});
