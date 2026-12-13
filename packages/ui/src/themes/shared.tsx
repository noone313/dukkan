'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Locale, StoreProductSummary } from './types';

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

export function ImageBox({
  src,
  alt,
  className,
  imgClassName,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[linear-gradient(135deg,var(--st-primary),var(--st-accent))] ${className ?? ''}`}
        aria-hidden
      >
        <span className="text-3xl font-semibold text-white/80">{alt.slice(0, 1)}</span>
      </div>
    );
  }
  return (
    <div className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className={`size-full object-cover ${imgClassName ?? ''}`}
        loading="lazy"
      />
    </div>
  );
}

export function AddToCartButton({
  slug,
  productId,
  variantId,
  disabled,
  label,
  className,
}: {
  slug: string;
  productId: string;
  variantId?: string | null;
  disabled?: boolean;
  label: string;
  className?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={disabled || loading}
      onClick={async () => {
        setLoading(true);
        try {
          const res = await fetch(`/api/storefront/${slug}/cart/items`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId, variantId: variantId ?? null, qty: 1 }),
          });
          if (res.ok) {
            window.dispatchEvent(new CustomEvent('dukkan:cart'));
            setDone(true);
            setTimeout(() => setDone(false), 1600);
          }
        } finally {
          setLoading(false);
        }
      }}
      className={className}
    >
      {done ? '✓' : loading ? '…' : label}
    </button>
  );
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
        /* offline — keep last known count */
      }
    };
    load();
    const handler = () => load();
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

export function bestProductHref(base: string, product: StoreProductSummary): string {
  return `${base}/p/${product.slug}`;
}
