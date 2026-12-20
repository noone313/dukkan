// FIX: journal modular architecture - extracted ProductPage with showAuthorByline option
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ThemeProductPageProps } from '../types';
import {
  AddToCartButton,
  DeliveryInfo,
  PurchasePanel,
  ThemedImage,
  discountPct,
  effectivePrice,
  money,
  pName,
  trackRecentlyViewed,
} from '../shared';
import { journalOptions } from './home';
import { ProductCard } from './home';

const t = (locale: 'ar' | 'en', ar: string, en: string) => (locale === 'ar' ? ar : en);

export function ProductPage({ store, locale, base, categories, product, variants, related, categoryName }: ThemeProductPageProps) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    trackRecentlyViewed(store.slug, {
      slug: product.slug,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      price: product.price,
      salePrice: product.salePrice,
      image: product.images[0] ?? null,
    });
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setProgress(max > 0 ? Math.min(1, el.scrollTop / max) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [store.slug, product]);
  const name = pName(product, locale);
  const description = locale === 'ar' ? product.descriptionAr : product.descriptionEn;
  const opts = journalOptions(store);
  const faqs = locale === 'ar'
    ? [
        ['كيف أستخدمه؟', 'استخدم كمية صغيرة صباحًا ومساءً، ودلّك بلطف حتى الامتصاص.'],
        ['هل يناسب البشرة الحساسة؟', 'نعم، التركيبة خالية من العطور الاصطناعية والكحول.'],
        ['كم يستغرق التوصيل؟', 'من 2 إلى 5 أيام عمل، مع تغليف هدايا اختياري.'],
        ['هل يمكن الإرجاع؟', 'خلال 14 يومًا إذا كان المنتج مغلقًا وغير مستخدم.'],
      ]
    : [
        ['How do I use it?', 'Use a small amount morning and evening; massage gently until absorbed.'],
        ['Is it suitable for sensitive skin?', 'Yes — the formula is free of synthetic fragrance and alcohol.'],
        ['How long does delivery take?', '2–5 business days, with optional gift wrapping.'],
        ['Can I return it?', 'Within 14 days if the product is sealed and unused.'],
      ];
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent" aria-hidden>
        <div className="h-full origin-left bg-[var(--st-accent)] transition-transform duration-150 rtl:origin-right" style={{ transform: `scaleX(${progress})` }} />
      </div>
      <article className="mx-auto max-w-4xl px-4 pb-24 pt-10" data-testid="journal-product" data-show-byline={String(opts.showAuthorByline)}>
        <nav className="flex flex-wrap items-center justify-center gap-2 text-[10px] tracking-[0.2em] uppercase text-[var(--st-muted)]">
          <Link href={base} className="hover:text-[var(--st-fg)]">{t(locale, 'الرئيسية', 'Home')}</Link>
          <span className="opacity-40">·</span>
          {categoryName ? <span>{categoryName}</span> : null}
          <span className="opacity-40">·</span>
          <span>{t(locale, 'العدد الحالي', 'This issue')}</span>
        </nav>
        <header className="mx-auto mt-8 max-w-2xl text-center">
          <p className="text-[10px] tracking-[0.3em] uppercase text-[var(--st-muted)]">
            {product.sku ? `No. ${product.sku}` : t(locale, 'قطعة من الدفتر', 'From the journal')}
          </p>
          <h1 className="mt-4 font-[family-name:var(--st-font-display)] text-4xl leading-[1.1] text-balance md:text-6xl">{name}</h1>
          {/* FIX: showAuthorByline option - optional editorial byline under the title */}
          {opts.showAuthorByline ? (
            <p className="mt-4 text-center text-[10px] tracking-[0.24em] uppercase text-[var(--st-muted)]" data-testid="journal-byline">
              {t(locale, 'بقلم فريق الدار — بغداد · العدد الحالي', 'By the house desk — Baghdad · This issue')}
            </p>
          ) : null}
          {discountPct(product) ? (
            <p className="mt-4 text-[11px] tracking-[0.22em] uppercase text-[var(--st-accent)]">
              {t(locale, 'إصدار محدود', 'Limited release')} · −{discountPct(product)}%
            </p>
          ) : null}
        </header>

        <div className="mt-12 overflow-hidden rounded-[var(--st-radius)] bg-[var(--st-band)]">
          <ThemedImage src={product.images[0]} alt={name} className="aspect-[16/10] w-full" sizes="(max-width: 896px) 100vw, 896px" priority />
        </div>
        <p className="mt-4 text-center text-[10px] tracking-[0.22em] uppercase text-[var(--st-muted)]">
          {t(locale, 'من الاستوديو — بغداد', 'From the studio — Baghdad')}
        </p>

        <div className="mx-auto mt-14 max-w-2xl text-center">
          <p className="font-[family-name:var(--st-font-display)] text-2xl leading-relaxed md:text-[1.7rem]">
            {description ?? t(locale, 'قطعة تُصنع على دفعات صغيرة، بوصفة تحفظها الدار جيلًا بعد جيل.', 'A piece made in small batches, from a recipe the house has kept for generations.')}
          </p>
        </div>

        <div className="mx-auto mt-12 max-w-xl rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-6">
          <PurchasePanel slug={store.slug} base={base} locale={locale} currency={store.currency} product={product} variants={variants} stickyBar={false} />
        </div>

        <section className="mx-auto mt-16 max-w-2xl">
          <h2 className="text-[11px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'التفاصيل', 'The details')}</h2>
          <div className="mt-4 whitespace-pre-line text-[15px] leading-8 text-[var(--st-muted)]">
            {description ?? t(locale, 'مواد طبيعية، تعبئة قابلة لإعادة الاستخدام، وتواريخ إنتاج واضحة على كل عبوة.', 'Natural materials, refillable packaging, and clear production dates on every bottle.')}
          </div>
        </section>

        {product.images.length > 1 ? (
          <div className="mx-auto mt-12 grid max-w-2xl grid-cols-2 gap-4">
            {product.images.slice(1, 3).map((src, i) => (
              <ThemedImage key={src + i} src={src} alt={`${name} ${i + 2}`} className="aspect-[3/4] w-full rounded-[var(--st-radius)]" sizes="45vw" />
            ))}
          </div>
        ) : null}

        <section className="mx-auto mt-16 max-w-2xl">
          <h2 className="text-[11px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'طريقة الاستخدام', 'How to use')}</h2>
          <ol className="mt-4 list-inside list-decimal space-y-2 text-[15px] leading-8 text-[var(--st-muted)]">
            <li>{t(locale, 'ابدأ بكمية صغيرة على بشرة نظيفة.', 'Begin with a small amount on clean skin.')}</li>
            <li>{t(locale, 'دلّك بحركات دائرية لطيفة حتى الامتصاص.', 'Massage in gentle circles until absorbed.')}</li>
            <li>{t(locale, 'أعد الكرّ صباحًا ومساءً.', 'Repeat morning and evening.')}</li>
          </ol>
        </section>

        <section className="mx-auto mt-14 max-w-2xl">
          <DeliveryInfo locale={locale} />
        </section>

        <section className="mx-auto mt-14 max-w-2xl">
          <h2 className="text-[11px] tracking-[0.3em] uppercase text-[var(--st-muted)]">{t(locale, 'أسئلة متكررة', 'Questions')}</h2>
          <div className="mt-3 divide-y divide-[var(--st-border)] border-y border-[var(--st-border)]">
            {faqs.map(([q, a]) => (
              <details key={q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14.5px] font-medium">
                  {q}
                  <span className="text-lg leading-none text-[var(--st-muted)] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[13.5px] leading-7 text-[var(--st-muted)]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {related.length > 0 ? (
          <section className="mt-20">
            <h2 className="border-t border-[var(--st-border)] pt-10 text-center font-[family-name:var(--st-font-display)] text-3xl">
              {t(locale, 'من العدد نفسه', 'From the same issue')}
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2">
              {related.slice(0, 2).map((p, i) => (
                <div key={p.id} className={i % 2 === 1 ? 'sm:mt-14' : ''}>
                  <ProductCard store={store} locale={locale} base={base} categories={categories} product={p} />
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </article>

      {/* FIX: variant products are bought through PurchasePanel (variant choice required); no sticky add without variant */}
      {variants.length === 0 ? (
        <div className="st-sticky-buy fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-bg)_94%,transparent)] px-4 py-3 backdrop-blur md:inset-x-auto md:bottom-6 md:end-6 md:w-[360px] md:rounded-[var(--st-radius)] md:border md:shadow-[var(--st-shadow)]">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--st-muted)]">{t(locale, 'الطلب الآن', 'Order now')}</p>
            <p className="mt-0.5 truncate text-sm font-medium">{money(effectivePrice(product).current, store.currency, locale)}</p>
          </div>
          {product.stock > 0 ? (
            <AddToCartButton
              slug={store.slug}
              productId={product.id}
              label={t(locale, 'أضف إلى السلة', 'Add to cart')}
              className="h-11 shrink-0 rounded-full bg-[var(--st-primary)] px-6 text-[12.5px] font-medium text-[var(--st-primary-fg)]"
            />
          ) : (
            <span className="text-[11px] uppercase tracking-wide text-[var(--st-muted)]">{t(locale, 'نفد', 'Sold out')}</span>
          )}
        </div>
      ) : null}
    </>
  );
}
