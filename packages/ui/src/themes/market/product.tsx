// FIX: market modular architecture - extracted ProductPage
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronRight, ShieldCheck, Star, Truck } from 'lucide-react';
import type { ThemeProductPageProps } from '../types';
import {
  DeliveryInfo,
  PurchasePanel,
  ThemedImage,
  bestProductHref,
  cx,
  effectivePrice,
  money,
  pName,
  trackRecentlyViewed,
} from '../shared';
import { ThemeButton } from '../../primitives';
import { ProductCard } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function ProductPage({ store, locale, base, categories, product, variants, related, categoryName, categorySlug }: ThemeProductPageProps) {
  const [image, setImage] = useState(0);
  const [tab, setTab] = useState<'overview' | 'specs' | 'shipping' | 'reviews'>('overview');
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
  const gallery = product.images.length > 0 ? product.images : [''];
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16">
      <nav className="flex flex-wrap items-center gap-1.5 py-4 text-[11.5px] text-[var(--st-muted)]">
        <Link href={base} className="hover:text-[var(--st-primary)]">{t(locale, 'الرئيسية', 'Home')}</Link>
        <ChevronRight className="size-3 rtl:rotate-180" />
        {categoryName && categorySlug ? (
          <>
            <Link href={`${base}/c/${categorySlug}`} className="hover:text-[var(--st-primary)]">{categoryName}</Link>
            <ChevronRight className="size-3 rtl:rotate-180" />
          </>
        ) : null}
        <span className="text-[var(--st-fg)]">{name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3">
          <div className="overflow-hidden border border-[var(--st-border)] bg-[var(--st-bg)]">
            <ThemedImage src={gallery[image]} alt={name} className="aspect-[4/3] w-full" sizes="(max-width: 1024px) 100vw, 55vw" priority />
          </div>
          {gallery.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {gallery.map((src, i) => (
                <ThemeButton bare key={src + i} type="button" onClick={() => setImage(i)} aria-pressed={i === image} className={cx('w-20 shrink-0 overflow-hidden border', i === image ? 'border-[var(--st-primary)]' : 'border-[var(--st-border)]')}>
                  <ThemedImage src={src} alt={`${name} ${i + 1}`} className="aspect-square w-full" sizes="80px" />
                </ThemeButton>
              ))}
            </div>
          ) : null}
        </div>

        <div className="space-y-4 lg:sticky lg:top-[152px] lg:self-start">
          <div className="rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-5">
            <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-medium">
              <span className="rounded-[2px] bg-[color-mix(in_srgb,var(--st-primary)_10%,transparent)] px-1.5 py-0.5 text-[var(--st-primary)]">
                {t(locale, 'ضمان سنة', '1-year warranty')}
              </span>
              <span className={cx('rounded-[2px] px-1.5 py-0.5', product.stock > 0 ? 'bg-[color-mix(in_srgb,#2f7d4f_12%,transparent)] text-[#2f7d4f]' : 'bg-[var(--st-band)] text-[var(--st-muted)]')}>
                {product.stock > 0 ? t(locale, `متوفر · ${product.stock} بالمخزون`, `In stock · ${product.stock}`) : t(locale, 'نفد المخزون', 'Out of stock')}
              </span>
              {product.sku ? <span className="text-[var(--st-muted)]">SKU {product.sku}</span> : null}
            </div>
            <h1 className="mt-3 text-2xl font-semibold leading-snug">{name}</h1>
            <div className="mt-4">
              <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} />
            </div>
            <ul className="mt-5 space-y-2 border-t border-[var(--st-border)] pt-4 text-[12px] text-[var(--st-muted)]">
              <li className="flex items-center gap-2"><Truck className="size-4 text-[var(--st-primary)]" /> {t(locale, 'توصيل خلال 2–5 أيام عمل', 'Delivery in 2–5 business days')}</li>
              <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-[var(--st-primary)]" /> {t(locale, 'ضمان سنة على الأجهزة والأدوات', '1-year warranty on devices and tools')}</li>
            </ul>
          </div>
        </div>
      </div>

      <section className="mt-6 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)]">
        <div className="flex overflow-x-auto border-b border-[var(--st-border)] px-4">
          {([
            ['overview', t(locale, 'نظرة عامة', 'Overview')],
            ['specs', t(locale, 'المواصفات', 'Specifications')],
            ['shipping', t(locale, 'الشحن والإرجاع', 'Shipping & returns')],
            ['reviews', t(locale, 'التقييمات', 'Reviews')],
          ] as const).map(([key, label]) => (
            <ThemeButton bare key={key} type="button" onClick={() => setTab(key)} className={cx('whitespace-nowrap border-b-2 px-4 py-3 text-[12.5px] font-medium', tab === key ? 'border-[var(--st-primary)] text-[var(--st-fg)]' : 'border-transparent text-[var(--st-muted)]')}>
              {label}
            </ThemeButton>
          ))}
        </div>
        <div className="p-5 text-sm leading-7 text-[var(--st-muted)]">
          {tab === 'overview' ? (
            <p className="whitespace-pre-line">{description ?? t(locale, 'منتج مختار بعناية من تشكيلة المتجر.', 'A considered pick from the store catalogue.')}</p>
          ) : null}
          {tab === 'specs' ? (
            <table className="w-full max-w-xl text-[13px]">
              <tbody className="divide-y divide-[var(--st-border)]">
                {[
                  [t(locale, 'رمز المنتج', 'SKU'), product.sku ?? '—'],
                  [t(locale, 'التوفر', 'Availability'), product.stock > 0 ? t(locale, `${product.stock} قطعة`, `${product.stock} units`) : t(locale, 'نفد', 'Out of stock')],
                  [t(locale, 'القسم', 'Department'), categoryName ?? '—'],
                  [t(locale, 'الخيارات', 'Options'), variants.length > 0 ? variants.map((v) => (locale === 'ar' ? v.nameAr : v.nameEn)).join(' · ') : t(locale, 'قياسي', 'Standard')],
                ].map(([k, v]) => (
                  <tr key={k}>
                    <th className="w-40 py-2.5 text-start font-medium text-[var(--st-fg)]">{k}</th>
                    <td className="py-2.5">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
          {tab === 'shipping' ? <DeliveryInfo locale={locale} /> : null}
          {tab === 'reviews' ? (
            <div className="flex flex-col items-start gap-2 py-6">
              <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--st-fg)]">
                <Star className="size-4 text-[var(--st-accent)]" /> {t(locale, 'لا تقييمات بعد', 'No reviews yet')}
              </p>
              <p className="text-[12.5px]">{t(locale, 'كن أول من يشارك تجربته بعد استلام الطلب.', 'Be the first to share your experience after delivery.')}</p>
            </div>
          ) : null}
        </div>
      </section>

      {related.length > 0 ? (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold">{t(locale, 'قارن مع منتجات مشابهة', 'Compare with similar')}</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {related.slice(0, 3).map((p) => (
              <Link key={p.id} href={bestProductHref(base, p)} className="flex items-center gap-3 rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-3 hover:border-[var(--st-primary)]">
                <ThemedImage src={p.images[0]} alt={pName(p, locale)} className="size-16 shrink-0 border border-[var(--st-border)]" sizes="64px" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{pName(p, locale)}</span>
                  <span className="mt-0.5 block text-[12px] tabular-nums text-[var(--st-muted)]">{money(effectivePrice(p).current, store.currency, locale)}</span>
                  <span className={cx('mt-1 inline-block rounded-[2px] px-1.5 py-0.5 text-[10px]', p.stock > 0 ? 'bg-[color-mix(in_srgb,#2f7d4f_12%,transparent)] text-[#2f7d4f]' : 'bg-[var(--st-band)] text-[var(--st-muted)]')}>
                    {p.stock > 0 ? t(locale, 'متوفر', 'In stock') : t(locale, 'نفد', 'Out')}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {related.length > 0 ? (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between border-b border-[var(--st-border)] pb-3">
            <h2 className="text-lg font-semibold">{t(locale, 'منتجات ذات صلة', 'Related products')}</h2>
            <Link href={`${base}/products`} className="text-[12px] font-medium text-[var(--st-primary)] hover:underline">{t(locale, 'عرض الكل', 'View all')}</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} store={store} locale={locale} base={base} categories={categories} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
