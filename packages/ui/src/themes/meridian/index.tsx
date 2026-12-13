'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Award, ChevronRight, Headphones, Menu, Search, ShieldCheck, Truck, User } from 'lucide-react';
import type { ThemeDefinition } from '../types';
import {
  AddToCartButton,
  CartTrigger,
  DeliveryInfo,
  LanguageSwitch,
  PurchasePanel,
  Reveal,
  SearchBox,
  SectionHeading,
  StickyHeader,
  ThemedImage,
  bestProductHref,
  discountPct,
  effectivePrice,
  money,
  pName,
  trackRecentlyViewed,
} from '../shared';

const meridian: ThemeDefinition = {
  id: 'meridian',
  name: 'Meridian',
  tagline: {
    ar: 'متجر مؤسسي موثوق بالكحلي والبيج',
    en: 'A trusted retail storefront in navy and paper',
  },
  tokens: {
    bg: '#f7f8f9',
    card: '#ffffff',
    fg: '#1b2430',
    muted: '#5b6472',
    border: '#dfe3e8',
    primary: '#1d3557',
    primaryFg: '#f7f9fb',
    accent: '#9c7c46',
    accentFg: '#fbf8f2',
    radius: '6px',
    shadow: '0 18px 44px -28px rgba(23, 38, 62, 0.35)',
    band: '#eef1f4',
  },
  fonts: {
    displayAr: 'var(--font-plex)',
    displayEn: 'var(--font-manrope)',
    ar: ['plex', 'tajawal', 'alexandria', 'readex'],
    en: ['manrope', 'inter', 'dmSans', 'space'],
  },
  palette: {
    primary: ['#1d3557', '#142c46', '#2a4668', '#263238'],
    accent: ['#9c7c46', '#8a6d3b', '#b08968', '#5f7066'],
  },

  AnnouncementBar({ store, locale }) {
    const text = locale === 'ar' ? store.announcementAr : store.announcementEn;
    if (!text) return null;
    return (
      <div className="bg-[var(--st-primary)] px-4 py-1.5 text-center text-[11px] tracking-wide text-[var(--st-primary-fg)]">
        {text}
      </div>
    );
  },

  Header({ store, locale, base, categories }) {
    return (
      <StickyHeader className="group">
        <div className="border-b border-[var(--st-border)] bg-[var(--st-card)]">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-5 px-4 transition-all group-data-[scrolled=true]:h-14">
            <details className="relative lg:hidden">
              <summary className="flex list-none items-center" aria-label="Menu">
                <Menu className="size-5" />
              </summary>
              <nav className="st-pop absolute start-0 top-full z-50 flex w-60 flex-col gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4 text-sm shadow-[var(--st-shadow)]">
                {categories.map((c) => (
                  <Link key={c.id} href={`${base}/c/${c.slug}`}>{locale === 'ar' ? c.nameAr : c.nameEn}</Link>
                ))}
                <LanguageSwitch locale={locale} className="text-[var(--st-muted)]" />
              </nav>
            </details>

            <Link href={base} className="flex shrink-0 items-center gap-2">
              {store.logoUrl ? (
                <ThemedImage src={store.logoUrl} alt={store.name} className="size-8 rounded-[calc(var(--st-radius)*0.7)]" sizes="32px" imgClassName="object-contain" />
              ) : (
                <span className="grid size-8 place-items-center rounded-[calc(var(--st-radius)*0.7)] bg-[var(--st-primary)] text-sm font-semibold text-[var(--st-primary-fg)]">
                  {store.name.slice(0, 1)}
                </span>
              )}
              <span className="hidden text-[15px] font-semibold tracking-tight sm:block">{store.name}</span>
            </Link>

            <div className="hidden flex-1 items-center gap-2 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-bg)] px-3 py-2 lg:flex">
              <Search className="size-4 text-[var(--st-muted)]" />
              <div className="flex-1">
                <SearchBox
                  slug={store.slug}
                  base={base}
                  locale={locale}
                  currency={store.currency}
                  inputClassName="text-sm"
                  placeholder={locale === 'ar' ? 'ابحث عن منتج، ماركة، أو رمز…' : 'Search products, brands, or SKUs…'}
                />
              </div>
            </div>

            <div className="ms-auto flex items-center gap-5 text-[12px]">
              <Link href={`${base}/account`} className="hidden items-center gap-1.5 text-[var(--st-muted)] hover:text-[var(--st-primary)] sm:flex">
                <User className="size-4" /> {locale === 'ar' ? 'حسابي' : 'Account'}
              </Link>
              <CartTrigger slug={store.slug} iconClassName="block size-[18px]" />
            </div>
          </div>

          <div className="hidden border-t border-[var(--st-border)] lg:block">
            <nav className="mx-auto flex h-10 max-w-6xl items-center gap-8 px-4 text-[12px] font-medium text-[var(--st-muted)]">
              <Link href={`${base}/products`} className="text-[var(--st-fg)] hover:text-[var(--st-primary)]">
                {locale === 'ar' ? 'كل المنتجات' : 'All products'}
              </Link>
              {categories.slice(0, 5).map((c) => (
                <Link key={c.id} href={`${base}/c/${c.slug}`} className="flex items-center gap-1 hover:text-[var(--st-primary)]">
                  {locale === 'ar' ? c.nameAr : c.nameEn}
                </Link>
              ))}
              <span className="ms-auto flex items-center gap-1 text-[11px] text-[var(--st-accent)]">
                <Award className="size-3.5" /> {locale === 'ar' ? 'ضمان أصالة' : 'Authenticity guaranteed'}
              </span>
            </nav>
          </div>
        </div>
      </StickyHeader>
    );
  },

  Hero({ store, locale, base }) {
    const title = locale === 'ar' ? store.heroTitleAr : store.heroTitleEn;
    const subtitle = locale === 'ar' ? store.heroSubtitleAr : store.heroSubtitleEn;
    const points =
      locale === 'ar'
        ? [
            { icon: Truck, title: 'توصيل سريع', body: 'خلال 2–5 أيام عمل' },
            { icon: ShieldCheck, title: 'دفع آمن', body: 'مشفّر بالكامل' },
            { icon: Headphones, title: 'دعم مباشر', body: 'طوال أيام الأسبوع' },
          ]
        : [
            { icon: Truck, title: 'Fast delivery', body: '2–5 business days' },
            { icon: ShieldCheck, title: 'Secure payment', body: 'Fully encrypted' },
            { icon: Headphones, title: 'Live support', body: 'All week long' },
          ];
    return (
      <section className="bg-[var(--st-card)]">
        <div className="mx-auto grid max-w-6xl items-stretch gap-0 px-0 md:grid-cols-2">
          <Reveal className="flex flex-col justify-center px-6 py-14 md:px-10 md:py-20">
            <p className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--st-accent)_12%,transparent)] px-3 py-1 text-[11px] font-medium text-[var(--st-accent)]">
              {locale === 'ar' ? 'متجر موثوق منذ 2019' : 'Trusted retail since 2019'}
            </p>
            <h1 className="font-[family-name:var(--st-font-display)] text-3xl leading-tight font-semibold tracking-tight text-balance md:text-[2.9rem]">
              {title}
            </h1>
            {subtitle ? <p className="mt-4 max-w-md text-[15px] leading-7 text-[var(--st-muted)]">{subtitle}</p> : null}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={`${base}/products`}
                className="inline-flex h-11 items-center gap-2 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-6 text-sm font-medium text-[var(--st-primary-fg)] transition-transform active:scale-[0.98]"
              >
                {locale === 'ar' ? 'تسوق الآن' : 'Shop now'} <ChevronRight className="size-4 rtl:rotate-180" />
              </Link>
              <Link
                href={`${base}/products?sort=price_asc`}
                className="inline-flex h-11 items-center rounded-[var(--st-radius)] border border-[var(--st-border)] px-6 text-sm font-medium hover:border-[var(--st-primary)] hover:text-[var(--st-primary)]"
              >
                {locale === 'ar' ? 'أفضل الأسعار' : 'Best prices'}
              </Link>
            </div>
          </Reveal>
          <Reveal delay={100} className="relative min-h-72 md:min-h-[480px]">
            <ThemedImage src={store.heroImageUrl} alt={store.name} className="absolute inset-0" sizes="(max-width: 768px) 100vw, 50vw" priority />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d1b2a]/45 via-transparent to-transparent" aria-hidden />
            <div className="absolute bottom-4 start-4 rounded-[var(--st-radius)] bg-[var(--st-card)]/92 px-4 py-3 text-xs shadow-[var(--st-shadow)] backdrop-blur">
              <p className="font-semibold">{store.name}</p>
              <p className="mt-0.5 text-[var(--st-muted)]">{locale === 'ar' ? 'خدمة موثوقة • أسعار واضحة' : 'Trusted service · clear pricing'}</p>
            </div>
          </Reveal>
        </div>
        <div className="border-t border-[var(--st-border)] bg-[var(--st-band)]">
          <div className="mx-auto grid max-w-6xl gap-4 px-6 py-6 sm:grid-cols-3 md:px-10">
            {points.map((pt) => (
              <div key={pt.title} className="flex items-center gap-3">
                <pt.icon className="size-5 text-[var(--st-accent)]" />
                <div>
                  <p className="text-[13px] font-semibold">{pt.title}</p>
                  <p className="text-[11.5px] text-[var(--st-muted)]">{pt.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  },

  CategoryStrip({ locale, base, categories }) {
    if (!categories.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 py-14">
        <SectionHeading
          kicker={locale === 'ar' ? 'تسوق حسب الفئة' : 'Shop by category'}
          title={locale === 'ar' ? 'الفئات الرئيسية' : 'Main departments'}
        />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.slice(0, 4).map((c, i) => (
            <Reveal key={c.id} delay={i * 60}>
              <Link
                href={`${base}/c/${c.slug}`}
                className="group flex items-center gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 transition-colors hover:border-[var(--st-primary)]"
              >
                <ThemedImage
                  src={c.imageUrl}
                  alt={locale === 'ar' ? c.nameAr : c.nameEn}
                  className="size-16 shrink-0 rounded-[calc(var(--st-radius)*0.7)]"
                  sizes="64px"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium group-hover:text-[var(--st-primary)]">
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--st-muted)]">{locale === 'ar' ? 'تصفح القسم' : 'Browse section'}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    );
  },

  ProductCard({ store, locale, base, product }) {
    const { current, original } = effectivePrice(product);
    const pct = discountPct(product);
    return (
      <article className="group flex h-full flex-col rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 transition-shadow hover:shadow-[var(--st-shadow)]">
        <Link href={bestProductHref(base, product)} className="relative block overflow-hidden rounded-[calc(var(--st-radius)*0.8)] bg-[var(--st-bg)]">
          <ThemedImage
            src={product.images[0]}
            alt={pName(product, locale)}
            className="aspect-square w-full"
            sizes="(max-width: 768px) 50vw, 25vw"
            imgClassName="transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute start-2 top-2 flex flex-col gap-1">
            {pct ? (
              <span className="rounded-[3px] bg-[var(--st-accent)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--st-accent-fg)]">
                −{pct}%
              </span>
            ) : null}
            {product.stock === 0 ? (
              <span className="rounded-[3px] bg-[var(--st-fg)] px-1.5 py-0.5 text-[10px] text-[var(--st-bg)]">
                {locale === 'ar' ? 'نفد' : 'Out'}
              </span>
            ) : null}
          </div>
        </Link>
        <div className="flex flex-1 flex-col px-1 pt-3">
          <Link href={bestProductHref(base, product)} className="line-clamp-2 text-[13.5px] font-medium leading-5 hover:text-[var(--st-primary)]">
            {pName(product, locale)}
          </Link>
          <p className="mt-1 text-[11px] text-[var(--st-muted)]">
            {product.sku ? `SKU ${product.sku}` : locale === 'ar' ? 'متوفر بالمخزون' : 'In catalog'}
            {product.stock > 0 && product.stock <= 5 ? ` · ${locale === 'ar' ? `آخر ${product.stock}` : `only ${product.stock} left`}` : ''}
          </p>
          <div className="mt-auto flex items-end justify-between gap-2 pt-3">
            <div>
              <p className="text-[15px] font-semibold">{money(current, store.currency, locale)}</p>
              {original ? <p className="text-[11px] text-[var(--st-muted)] line-through">{money(original, store.currency, locale)}</p> : null}
            </div>
            {product.stock > 0 ? (
              <AddToCartButton
                slug={store.slug}
                productId={product.id}
                label={locale === 'ar' ? 'أضف' : 'Add'}
                className="h-8 rounded-[var(--st-radius)] bg-[var(--st-primary)] px-3 text-[12px] font-medium text-[var(--st-primary-fg)] transition-transform active:scale-95"
              />
            ) : null}
          </div>
        </div>
      </article>
    );
  },

  ProductGridSection({ store, locale, base, categories, products, title, subtitle, viewAllHref }) {
    if (!products.length) return null;
    return (
      <section className="mx-auto max-w-6xl px-4 py-14">
        <SectionHeading
          kicker={locale === 'ar' ? 'الأكثر مبيعاً' : 'Best sellers'}
          title={title}
          action={
            viewAllHref ? (
              <Link href={viewAllHref} className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--st-primary)] hover:underline">
                {locale === 'ar' ? 'عرض الكل' : 'View all'} <ChevronRight className="size-4 rtl:rotate-180" />
              </Link>
            ) : undefined
          }
        />
        {subtitle ? <p className="-mt-4 mb-6 text-sm text-[var(--st-muted)]">{subtitle}</p> : null}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 50} className="h-full">
              <meridian.ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
            </Reveal>
          ))}
        </div>
      </section>
    );
  },

  ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }) {
    useEffect(() => {
      trackRecentlyViewed(store.slug, {
        slug: product.slug,
        nameAr: product.nameAr,
        nameEn: product.nameEn,
        price: product.price,
        salePrice: product.salePrice,
        image: product.images[0] ?? null,
      });
    }, [store.slug, product]);
    const name = pName(product, locale);
    const description = locale === 'ar' ? product.descriptionAr : product.descriptionEn;
    return (
      <div className="mx-auto max-w-6xl px-4 pb-16">
        <nav className="flex flex-wrap items-center gap-1.5 py-4 text-[12px] text-[var(--st-muted)]">
          <Link href={base} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? 'الرئيسية' : 'Home'}</Link>
          <ChevronRight className="size-3 rtl:rotate-180" />
          {categoryName && categorySlug ? (
            <>
              <Link href={`${base}/c/${categorySlug}`} className="hover:text-[var(--st-primary)]">{categoryName}</Link>
              <ChevronRight className="size-3 rtl:rotate-180" />
            </>
          ) : null}
          <span className="text-[var(--st-fg)]">{name}</span>
        </nav>

        <div className="grid gap-8 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-4 md:grid-cols-2 md:p-6">
          <div className="space-y-3">
            <ThemedImage src={product.images[0]} alt={name} className="group aspect-square w-full rounded-[calc(var(--st-radius)*0.8)]" sizes="(max-width: 768px) 100vw, 50vw" imgClassName="transition-transform duration-500 group-hover:scale-105" priority />
            {product.images.length > 1 ? (
              <div className="grid grid-cols-4 gap-2">
                {product.images.slice(1, 5).map((src, i) => (
                  <ThemedImage key={src + i} src={src} alt={`${name} ${i + 2}`} className="aspect-square rounded-[calc(var(--st-radius)*0.6)]" sizes="15vw" />
                ))}
              </div>
            ) : null}
          </div>
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium">
              <span className="rounded-full bg-[color-mix(in_srgb,var(--st-primary)_9%,transparent)] px-2 py-0.5 text-[var(--st-primary)]">
                {locale === 'ar' ? 'أصلي 100%' : '100% authentic'}
              </span>
              {product.stock > 0 ? (
                <span className="rounded-full bg-[color-mix(in_srgb,#2f7d4f_12%,transparent)] px-2 py-0.5 text-[#2f7d4f]">
                  {locale === 'ar' ? 'متوفر' : 'In stock'}
                </span>
              ) : null}
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">{name}</h1>
            {product.sku ? <p className="mt-1 text-[11px] text-[var(--st-muted)]">SKU {product.sku}</p> : null}
            <div className="my-5 h-px bg-[var(--st-border)]" />
            <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
            <DeliveryInfo locale={locale} className="mt-7" />
          </div>
        </div>

        {description ? (
          <section className="mt-8 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-5 md:p-7">
            <h2 className="text-sm font-semibold">{locale === 'ar' ? 'تفاصيل المنتج' : 'Product details'}</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[var(--st-muted)]">{description}</p>
          </section>
        ) : null}

        {related.length > 0 ? (
          <section className="mt-12">
            <SectionHeading
              kicker={locale === 'ar' ? 'مقترحات' : 'Suggestions'}
              title={locale === 'ar' ? 'منتجات ذات صلة' : 'Related products'}
            />
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {related.map((p) => (
                <meridian.ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    );
  },

  Footer({ store, locale, base, categories, pages }) {
    return (
      <footer className="mt-10 border-t border-[var(--st-border)] bg-[var(--st-card)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="text-base font-semibold">{store.name}</p>
            <p className="mt-3 max-w-xs text-[13px] leading-6 text-[var(--st-muted)]">
              {locale === 'ar'
                ? 'تجربة شراء واضحة وموثوقة: أسعار عادلة، شحن سريع، وخدمة عملاء حقيقية.'
                : 'A clear, dependable shopping experience: fair prices, fast shipping, real support.'}
            </p>
            <div className="mt-5 flex items-center gap-2 text-[11px] text-[var(--st-muted)]">
              <ShieldCheck className="size-4 text-[var(--st-accent)]" />
              {locale === 'ar' ? 'دفع آمن ومحمي' : 'Secure, protected payments'}
            </div>
          </div>
          <div className="md:col-span-2">
            <p className="mb-3 text-[12px] font-semibold">{locale === 'ar' ? 'المتجر' : 'Shop'}</p>
            <ul className="space-y-2 text-[13px] text-[var(--st-muted)]">
              <li><Link href={`${base}/products`} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? 'كل المنتجات' : 'All products'}</Link></li>
              {categories.slice(0, 3).map((c) => (
                <li key={c.id}><Link href={`${base}/c/${c.slug}`} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? c.nameAr : c.nameEn}</Link></li>
              ))}
            </ul>
          </div>
          <div className="md:col-span-2">
            <p className="mb-3 text-[12px] font-semibold">{locale === 'ar' ? 'المساعدة' : 'Support'}</p>
            <ul className="space-y-2 text-[13px] text-[var(--st-muted)]">
              {pages.map((p) => (
                <li key={p.slug}><Link href={`${base}/page/${p.slug}`} className="hover:text-[var(--st-primary)]">{p.title}</Link></li>
              ))}
              <li><Link href={`${base}/account`} className="hover:text-[var(--st-primary)]">{locale === 'ar' ? 'تتبع طلبي' : 'Track my order'}</Link></li>
            </ul>
          </div>
          <div className="md:col-span-4">
            <p className="mb-3 text-[12px] font-semibold">{locale === 'ar' ? 'تواصل معنا' : 'Contact us'}</p>
            <ul className="space-y-2 text-[13px] text-[var(--st-muted)]">
              {store.contactPhone ? <li dir="ltr" className="text-start">{store.contactPhone}</li> : null}
              {store.contactEmail ? <li dir="ltr" className="text-start">{store.contactEmail}</li> : null}
            </ul>
            <div className="mt-5 flex items-center gap-2">
              {['VISA', 'MC', 'COD'].map((tag) => (
                <span key={tag} className="rounded-[3px] border border-[var(--st-border)] px-2 py-1 text-[9.5px] font-semibold tracking-wide text-[var(--st-muted)]">
                  {tag}
                </span>
              ))}
            </div>
            <LanguageSwitch locale={locale} className="mt-5 inline-block text-[12px] text-[var(--st-muted)] hover:text-[var(--st-primary)]" />
          </div>
        </div>
        <div className="border-t border-[var(--st-border)] py-4 text-center text-[11px] text-[var(--st-muted)]">
          © {new Date().getFullYear()} {store.name} · {locale === 'ar' ? 'جميع الحقوق محفوظة' : 'All rights reserved'}
        </div>
      </footer>
    );
  },
};

export default meridian;
