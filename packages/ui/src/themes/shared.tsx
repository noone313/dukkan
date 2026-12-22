'use client';

// FIX: raw <button>/<input> replaced with ThemeButton/ThemeInput bare mode (same className, same DOM)
import { ThemeButton, ThemeInput } from '../primitives';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Check, Loader2, Minus, PackageSearch, Plus, Search, User, X } from 'lucide-react';
import { STOREFRONT_CUSTOMER_ACCOUNTS_ENABLED } from '@dukkan/shared';
import type { Locale, StoreProductSummary, StoreVariant } from './types';

export function money(amount: string | number, currency: string, locale: Locale): string {
  const value = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-IQ-u-nu-latn' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'IQD' ? 0 : 2,
    maximumFractionDigits: currency === 'IQD' ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function pName(p: { nameAr: string; nameEn: string }, locale: Locale): string {
  return locale === 'ar' ? p.nameAr : p.nameEn;
}

export function effectivePrice(p: { price: string; salePrice: string | null }): {
  current: number;
  original: number | null;
} {
  const price = parseFloat(p.price);
  const sale = p.salePrice ? parseFloat(p.salePrice) : null;
  return sale !== null && sale < price ? { current: sale, original: price } : { current: price, original: null };
}

export function discountPct(p: { price: string; salePrice: string | null }): number | null {
  const { current, original } = effectivePrice(p);
  if (!original) return null;
  return Math.round(((original - current) / original) * 100);
}

export function bestProductHref(base: string, product: { slug: string }): string {
  return `${base}/p/${product.slug}`;
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* ---------------------------------------------------------------- media */

export function ThemedImage({
  src,
  alt,
  className,
  imgClassName,
  sizes = '(max-width: 768px) 100vw, 33vw',
  priority = false,
  hoverSrc,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  hoverSrc?: string | null;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Callers may position the wrapper itself (e.g. absolute hero layers); only
  // add `relative` when no explicit position is supplied, otherwise Tailwind's
  // source order lets `relative` win and the fill image collapses to 0 height.
  const base = /(^|\s)(absolute|fixed|sticky)(\s|$)/.test(className ?? '')
    ? 'overflow-hidden'
    : 'relative overflow-hidden';
  if (!src || failed) {
    return (
      <div className={cx('st-placeholder', base, className)} aria-hidden>
        <span className="absolute inset-0 grid place-items-center font-[family-name:var(--st-font-display)] text-4xl opacity-35">
          {alt.slice(0, 1)}
        </span>
      </div>
    );
  }
  return (
    <div className={cx(base, className)}>
      {!loaded && <span className="st-skeleton absolute inset-0" aria-hidden />}
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cx(
          'object-cover',
          !priority && 'transition-opacity duration-700',
          priority || loaded ? 'opacity-100' : 'opacity-0',
          imgClassName,
        )}
      />
      {hoverSrc ? (
        <Image
          src={hoverSrc}
          alt=""
          fill
          sizes={sizes}
          aria-hidden
          className={cx('st-image-hover object-cover', imgClassName)}
        />
      ) : null}
    </div>
  );
}

/* --------------------------------------------------------------- reveal */

export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: 'div' | 'section' | 'article' | 'li';
}) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      node.classList.add('is-in');
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as never} className={cx('st-reveal', className)} style={{ '--st-delay': `${delay}ms` } as React.CSSProperties}>
      {children}
    </Tag>
  );
}

/* ------------------------------------------------------------ track order */

/**
 * Shared navbar/footer link for the storefront. Shows "Track order" and opens the
 * public lookup page, keeping live-preview query params. When
 * STOREFRONT_CUSTOMER_ACCOUNTS_ENABLED is true it reverts to the account link.
 */
export function TrackOrderLink({
  base,
  locale,
  className,
  iconClassName,
  textClassName,
  showText = true,
  onClick,
}: {
  base: string;
  locale: Locale;
  className?: string;
  iconClassName?: string;
  textClassName?: string;
  showText?: boolean;
  onClick?: () => void;
}) {
  const searchParams = useSearchParams();
  const query = searchParams?.get('preview') === '1' ? `?${searchParams.toString()}` : '';
  const accounts = STOREFRONT_CUSTOMER_ACCOUNTS_ENABLED;
  const text = accounts
    ? locale === 'ar'
      ? 'حسابي'
      : 'Account'
    : locale === 'ar'
      ? 'تتبّع طلبي'
      : 'Track order';
  const Icon = accounts ? User : PackageSearch;
  return (
    <Link
      href={`${base}/${accounts ? 'account' : 'track'}${query}`}
      aria-label={text}
      onClick={onClick}
      data-track-order-link
      className={cx(
        'st-track-link inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current',
        className,
      )}
    >
      <Icon className={cx('size-[18px] shrink-0', iconClassName)} aria-hidden />
      {showText ? <span className={textClassName}>{text}</span> : null}
    </Link>
  );
}

/* ---------------------------------------------------------------- header */

export function StickyHeader({ children, className }: { children: ReactNode; className?: string }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <div className={cx('st-header sticky top-0 z-40', className)} data-scrolled={scrolled}>
      {children}
    </div>
  );
}

/* ----------------------------------------------------------------- cart */

export function openCart() {
  window.dispatchEvent(new CustomEvent('dukkan:open-cart'));
}

export function CartCount({ slug, className }: { slug: string; className?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/storefront/${slug}/cart`);
        if (!res.ok) return;
        const data = (await res.json()) as { count: number };
        if (!cancelled) setCount(data.count ?? 0);
      } catch {
        /* keep last count */
      }
    };
    void load();
    const handler = () => void load();
    window.addEventListener('dukkan:cart', handler);
    return () => {
      cancelled = true;
      window.removeEventListener('dukkan:cart', handler);
    };
  }, [slug]);
  if (!count) return null;
  return (
    <span className={className} aria-label={`${count}`}>
      {count}
    </span>
  );
}

export function CartTrigger({
  slug,
  className,
  iconClassName,
  label,
}: {
  slug: string;
  className?: string;
  iconClassName?: string;
  label?: string;
}) {
  return (
    <ThemeButton bare
      type="button"
      data-cart-target
      onClick={openCart}
      className={cx('relative inline-flex items-center', className)}
      aria-label={label ?? 'Cart'}
    >
      <span className={iconClassName} aria-hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-full">
          <path d="M6 7h12l-1 13H7L6 7Z" strokeLinejoin="round" />
          <path d="M9 7a3 3 0 0 1 6 0" strokeLinecap="round" />
        </svg>
      </span>
      <CartCount
        slug={slug}
        className="absolute -end-1.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-[var(--st-primary)] px-1 text-[9px] font-semibold leading-4 text-[var(--st-primary-fg)]"
      />
    </ThemeButton>
  );
}

function flyToCart(from: HTMLElement) {
  const target = document.querySelector('[data-cart-target]') as HTMLElement | null;
  if (!target || typeof document === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const dot = document.createElement('span');
  dot.style.cssText = `position:fixed;left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px;width:10px;height:10px;border-radius:999px;background:var(--st-primary);z-index:90;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.25)`;
  document.body.appendChild(dot);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  dot
    .animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 60}px) scale(.9)`, opacity: 0.9, offset: 0.5 },
        { transform: `translate(${dx}px,${dy}px) scale(.4)`, opacity: 0 },
      ],
      { duration: 650, easing: 'cubic-bezier(.22,.61,.36,1)' },
    )
    .finished.finally(() => dot.remove());
}

export function AddToCartButton({
  slug,
  productId,
  variantId,
  qty = 1,
  disabled,
  label,
  className,
  openDrawer = true,
}: {
  slug: string;
  productId: string;
  variantId?: string | null;
  qty?: number;
  disabled?: boolean;
  label: string;
  className?: string;
  openDrawer?: boolean;
}) {
  const [state, setState] = useState<'idle' | 'adding' | 'added' | 'error'>('idle');
  return (
    <ThemeButton bare
      type="button"
      disabled={disabled || state === 'adding'}
      onClick={async (e) => {
        const button = e.currentTarget;
        setState('adding');
        try {
          const res = await fetch(`/api/storefront/${slug}/cart/items`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId, variantId: variantId ?? null, qty }),
          });
          if (!res.ok) throw new Error('add-failed');
          window.dispatchEvent(new CustomEvent('dukkan:cart'));
          flyToCart(button);
          setState('added');
          if (openDrawer) window.setTimeout(() => openCart(), 420);
          window.setTimeout(() => setState((s) => (s === 'added' ? 'idle' : s)), 1800);
        } catch {
          setState('error');
          window.setTimeout(() => setState('idle'), 1600);
        }
      }}
      className={className}
      data-state={state}
    >
      {state === 'adding' ? (
        <Loader2 className="size-4 animate-spin" />
      ) : state === 'added' ? (
        <Check className="size-4" />
      ) : (
        label
      )}
    </ThemeButton>
  );
}

/* ------------------------------------------------------------ language */

export function LanguageSwitch({ locale, className }: { locale: Locale; className?: string }) {
  const pathname = usePathname() || '/';
  const other: Locale = locale === 'ar' ? 'en' : 'ar';
  const href = pathname.match(/^\/(ar|en)(\/|$)/)
    ? pathname.replace(/^\/(ar|en)/, `/${other}`)
    : `/${other}${pathname === '/' ? '' : pathname}`;
  return (
    <Link href={href} className={className} prefetch={false}>
      {other === 'ar' ? 'العربية' : 'English'}
    </Link>
  );
}

/* ------------------------------------------------------------ search */

interface SearchHit {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  price: string;
  salePrice: string | null;
  images: string[];
  stock: number;
}

export function SearchBox({
  slug,
  base,
  locale,
  currency,
  className,
  inputClassName,
  placeholder,
  compact = false,
}: {
  slug: string;
  base: string;
  locale: Locale;
  currency: string;
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  compact?: boolean;
}) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!q.trim()) {
      setHits(null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/storefront/${slug}/products?q=${encodeURIComponent(q.trim())}&limit=5`);
        if (!res.ok) return;
        const data = (await res.json()) as { items: SearchHit[] };
        setHits(data.items.slice(0, 5));
      } catch {
        setHits([]);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [q, slug]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div ref={boxRef} className={cx('relative', className)}>
      <form
        action={`${base}/products`}
        onSubmit={() => setOpen(false)}
        className="flex items-center gap-2"
      >
        <Search className="size-4 shrink-0 opacity-60" aria-hidden />
        <ThemeInput bare
          name="q"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder ?? (locale === 'ar' ? 'ابحث في المتجر…' : 'Search the store…')}
          className={cx('w-full bg-transparent outline-none placeholder:opacity-50', inputClassName)}
          aria-label={placeholder ?? 'Search'}
        />
      </form>
      {open && q.trim() && hits ? (
        <div className="st-pop absolute inset-x-0 top-full z-50 mt-3 overflow-hidden rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] p-2 shadow-[var(--st-shadow)]">
          {hits.length === 0 ? (
            <p className="px-3 py-4 text-xs text-[var(--st-muted)]">
              {locale === 'ar' ? 'لا نتائج مطابقة' : 'No matching products'}
            </p>
          ) : (
            <ul>
              {hits.map((hit) => (
                <li key={hit.id}>
                  <Link
                    href={bestProductHref(base, hit)}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-[calc(var(--st-radius)*0.75)] px-2 py-2 hover:bg-[color-mix(in_srgb,var(--st-fg)_5%,transparent)]"
                  >
                    <ThemedImage
                      src={hit.images[0]}
                      alt={pName(hit, locale)}
                      className="size-10 shrink-0 rounded-[calc(var(--st-radius)*0.6)]"
                      sizes="40px"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{pName(hit, locale)}</span>
                      <span className="block text-xs text-[var(--st-muted)]">
                        {money(effectivePrice(hit).current, currency, locale)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <ThemeButton bare
            type="button"
            onClick={() => setOpen(false)}
            className="absolute end-1 top-1 grid size-6 place-items-center rounded-full text-[var(--st-muted)]"
            aria-label="Close"
          >
            <X className="size-3.5" />
          </ThemeButton>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------ purchase */

export function PurchasePanel({
  slug,
  base,
  locale,
  currency,
  product,
  variants,
  compact = false,
  stickyBar = true,
  className,
}: {
  slug: string;
  base: string;
  locale: Locale;
  currency: string;
  product: { id: string; price: string; salePrice: string | null; stock: number };
  variants: StoreVariant[];
  compact?: boolean;
  stickyBar?: boolean;
  className?: string;
}) {
  const [variantId, setVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const variant = useMemo(() => variants.find((v) => v.id === variantId) ?? null, [variantId, variants]);
  const unit = useMemo(() => {
    if (variant?.price) return Number(variant.price);
    return effectivePrice(product).current;
  }, [variant, product]);
  const hasVariants = variants.length > 0;
  // FIX: variant products derive availability from variants (selected variant, or best variant before selection), not parent stock
  const available = variant
    ? variant.stock
    : hasVariants
      ? variants.reduce((max, v) => Math.max(max, v.stock), 0)
      : product.stock;
  const soldOut = available <= 0;
  const needsVariant = hasVariants && !variant;
  const unavailable = soldOut || needsVariant;
  const maxQty = Math.max(1, Math.min(99, available));
  const label = {
    add: locale === 'ar' ? 'أضف إلى السلة' : 'Add to cart',
    soldOut: locale === 'ar' ? 'نفد المخزون' : 'Sold out',
    qty: locale === 'ar' ? 'الكمية' : 'Quantity',
    options: locale === 'ar' ? 'الخيارات' : 'Options',
    left: (n: number) => (locale === 'ar' ? `متبقي ${n} فقط` : `Only ${n} left`),
  };
  const { original } = effectivePrice(product);

  return (
    <div className={cx('space-y-6', className)}>
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="st-price font-[family-name:var(--st-font-display)] text-3xl tracking-tight">
          {money(unit, currency, locale)}
        </span>
        {original && !variant ? (
          <span className="text-sm text-[var(--st-muted)] line-through">{money(original, currency, locale)}</span>
        ) : null}
        {!needsVariant && available > 0 && available <= 5 ? (
          <span className="rounded-full bg-[color-mix(in_srgb,var(--st-accent)_14%,transparent)] px-2.5 py-1 text-[11px] text-[var(--st-accent)]">
            {label.left(available)}
          </span>
        ) : null}
      </div>

      {variants.length > 0 ? (
        <fieldset>
          <legend className="mb-2 text-[11px] tracking-[0.18em] uppercase text-[var(--st-muted)]">{label.options}</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((option) => {
              const selected = option.id === variantId;
              return (
                <ThemeButton bare
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setVariantId(option.id);
                    setQty(1);
                  }}
                  aria-pressed={selected}
                  className={cx(
                    'rounded-[calc(var(--st-radius)*0.7)] border px-3.5 py-2 text-sm transition-colors',
                    option.stock <= 0 && 'line-through opacity-40',
                    selected
                      ? 'border-[var(--st-primary)] bg-[color-mix(in_srgb,var(--st-primary)_8%,transparent)]'
                      : 'border-[var(--st-border)] hover:border-[var(--st-primary)]',
                  )}
                >
                  {locale === 'ar' ? option.nameAr : option.nameEn}
                </ThemeButton>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {!compact ? (
        <div>
          <p className="mb-2 text-[11px] tracking-[0.18em] uppercase text-[var(--st-muted)]">{label.qty}</p>
          <div className="inline-flex items-center rounded-[calc(var(--st-radius)*0.7)] border border-[var(--st-border)]">
            <ThemeButton bare
              type="button"
              className="grid size-10 place-items-center disabled:opacity-35"
              disabled={qty <= 1 || unavailable}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="−"
            >
              <Minus className="size-4" />
            </ThemeButton>
            <span className="w-10 text-center text-sm tabular-nums">{qty}</span>
            <ThemeButton bare
              type="button"
              className="grid size-10 place-items-center disabled:opacity-35"
              disabled={qty >= maxQty || unavailable}
              onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
              aria-label="+"
            >
              <Plus className="size-4" />
            </ThemeButton>
          </div>
        </div>
      ) : null}

      <AddToCartButton
        slug={slug}
        productId={product.id}
        variantId={variantId}
        qty={qty}
        disabled={unavailable}
        label={soldOut ? label.soldOut : label.add}
        className={cx(
          'st-cta flex h-12 w-full items-center justify-center gap-2 rounded-[calc(var(--st-radius)*0.8)] bg-[var(--st-primary)] px-6 text-sm font-medium tracking-wide text-[var(--st-primary-fg)] transition-[transform,opacity] hover:opacity-90 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40',
          className,
        )}
      />

      {stickyBar && !soldOut ? (
        <div className="st-sticky-buy fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-[var(--st-border)] bg-[color-mix(in_srgb,var(--st-bg)_92%,transparent)] px-4 py-3 backdrop-blur md:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-[var(--st-muted)]">{money(unit, currency, locale)}</p>
          </div>
          <AddToCartButton
            slug={slug}
            productId={product.id}
            variantId={variantId}
            qty={qty}
            disabled={unavailable}
            label={label.add}
            className="h-11 rounded-full bg-[var(--st-primary)] px-6 text-sm font-medium text-[var(--st-primary-fg)]"
          />
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------- quick view */

export function QuickViewButton({
  slug,
  locale,
  product,
  base,
  currency,
  className,
  label,
}: {
  slug: string;
  locale: Locale;
  product: StoreProductSummary;
  base: string;
  currency: string;
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<{ product: StoreProductSummary & { descriptionAr?: string; descriptionEn?: string }; variants: StoreVariant[] } | null>(null);
  useEffect(() => {
    if (!open || detail) return;
    fetch(`/api/storefront/${slug}/products/${product.slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setDetail({ product: d.product, variants: d.variants ?? [] }))
      .catch(() => setDetail(null));
  }, [open, detail, slug, product.slug]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <ThemeButton bare type="button" onClick={() => setOpen(true)} className={className}>
        {label ?? (locale === 'ar' ? 'نظرة سريعة' : 'Quick view')}
      </ThemeButton>
      {open ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <ThemeButton bare type="button" className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={() => setOpen(false)} aria-label="Close" />
          <div className="st-pop relative grid w-full max-w-3xl overflow-hidden rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-card)] shadow-[var(--st-shadow)] md:grid-cols-2">
            <ThemedImage
              src={product.images[0]}
              alt={pName(product, locale)}
              className="aspect-square w-full"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
            <div className="relative space-y-4 p-6">
              <ThemeButton bare
                type="button"
                onClick={() => setOpen(false)}
                className="absolute end-3 top-3 grid size-8 place-items-center rounded-full border border-[var(--st-border)]"
                aria-label="Close"
              >
                <X className="size-4" />
              </ThemeButton>
              <p className="text-[11px] tracking-[0.2em] uppercase text-[var(--st-muted)]">
                {locale === 'ar' ? 'نظرة سريعة' : 'Quick view'}
              </p>
              <h3 className="text-xl font-medium">{pName(product, locale)}</h3>
              {detail?.product.descriptionAr || detail?.product.descriptionEn ? (
                <p className="line-clamp-3 text-sm leading-6 text-[var(--st-muted)]">
                  {locale === 'ar' ? detail?.product.descriptionAr : detail?.product.descriptionEn}
                </p>
              ) : null}
              <PurchasePanel
                slug={slug}
                base={base}
                locale={locale}
                currency={currency}
                product={detail?.product ?? product}
                variants={detail?.variants ?? []}
                compact
                stickyBar={false}
              />
              <Link
                href={bestProductHref(base, product)}
                className="inline-flex items-center gap-1 text-xs tracking-wide uppercase text-[var(--st-muted)] hover:text-[var(--st-primary)]"
              >
                {locale === 'ar' ? 'التفاصيل الكاملة' : 'Full details'} <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------------- recently viewed */

interface RecentItem {
  slug: string;
  nameAr: string;
  nameEn: string;
  image: string | null;
  price: string;
  salePrice: string | null;
}

export function trackRecentlyViewed(storeSlug: string, item: Omit<RecentItem, 'image'> & { image?: string | null }) {
  try {
    const key = `dukkan:recent:${storeSlug}`;
    const prev = JSON.parse(localStorage.getItem(key) ?? '[]') as RecentItem[];
    const next = [{ ...item, image: item.image ?? null }, ...prev.filter((p) => p.slug !== item.slug)].slice(0, 8);
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
}

export function RecentlyViewed({
  storeSlug,
  base,
  locale,
  currency,
  className,
  title,
}: {
  storeSlug: string;
  base: string;
  locale: Locale;
  currency: string;
  className?: string;
  title?: string;
}) {
  const [items, setItems] = useState<RecentItem[]>([]);
  useEffect(() => {
    try {
      setItems((JSON.parse(localStorage.getItem(`dukkan:recent:${storeSlug}`) ?? '[]') as RecentItem[]).slice(0, 4));
    } catch {
      setItems([]);
    }
  }, [storeSlug]);
  if (items.length === 0) return null;
  return (
    <section className={className}>
      <h2 className="mb-4 text-lg font-medium">{title ?? (locale === 'ar' ? 'شوهد مؤخراً' : 'Recently viewed')}</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((item) => (
          <Link key={item.slug} href={`${base}/p/${item.slug}`} className="group block">
            <ThemedImage
              src={item.image}
              alt={pName(item, locale)}
              className="aspect-[4/5] w-full rounded-[var(--st-radius)]"
              sizes="(max-width: 768px) 50vw, 25vw"
            />
            <p className="mt-2 truncate text-sm group-hover:text-[var(--st-primary)]">{pName(item, locale)}</p>
            <p className="text-xs text-[var(--st-muted)]">{money(effectivePrice(item).current, currency, locale)}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- delivery info */

export function DeliveryInfo({ locale, className }: { locale: Locale; className?: string }) {
  const rows =
    locale === 'ar'
      ? [
          ['التوصيل', 'شحن سريع خلال 2–5 أيام عمل لكل المحافظات.'],
          ['الإرجاع', 'إرجاع مجاني خلال 14 يوماً من الاستلام.'],
          ['الدفع', 'دفع آمن عند الاستلام أو بالبطاقة.'],
        ]
      : [
          ['Delivery', 'Fast shipping in 2–5 business days nationwide.'],
          ['Returns', 'Free returns within 14 days of delivery.'],
          ['Payment', 'Secure card payment or cash on delivery.'],
        ];
  return (
    <dl className={cx('divide-y divide-[var(--st-border)] border-y border-[var(--st-border)]', className)}>
      {rows.map(([term, body]) => (
        <div key={term} className="grid gap-1 py-3 sm:grid-cols-[140px_1fr]">
          <dt className="text-[11px] tracking-[0.18em] uppercase text-[var(--st-muted)]">{term}</dt>
          <dd className="text-sm">{body}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SectionHeading({
  kicker,
  title,
  action,
}: {
  kicker?: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {kicker ? <p className="mb-2 text-[11px] tracking-[0.28em] uppercase text-[var(--st-muted)]">{kicker}</p> : null}
        <h2 className="font-[family-name:var(--st-font-display)] text-2xl tracking-tight md:text-3xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}
