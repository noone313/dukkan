'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Loader2, ShoppingBag } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';

interface SkippedItem {
  productId?: string;
  name: string;
  reason: string;
}

type Result =
  | { ok: true; skipped: SkippedItem[] }
  | { ok: false; code: string };

const COPY = {
  ar: {
    restoring: 'جارٍ استعادة سلتك…',
    invalidTitle: 'رابط الاستعادة غير موجود',
    invalidBody: 'هذا الرابط غير صالح أو انتهى صلاحيته. يمكنك متابعة التصفح وإنشاء سلة جديدة.',
    orderedTitle: 'هذه السلة استُخدمت من قبل',
    orderedBody: 'تم إتمام طلب بهذه السلة. يمكنك متابعة التصفح في المتجر.',
    dismissedTitle: 'هذه السلة تجاهلها التاجر',
    dismissedBody: 'أزال التاجر هذه السلة. يمكنك متابعة التصفح في المتجر.',
    unavailableTitle: 'لا توجد عناصر متوفرة حالياً',
    unavailableBody: 'كل عناصر هذه السلة نفدت مخزونها أو لم تعد متاحة. يمكنك متابعة التصفح في المتجر.',
    restoredTitle: 'تمت استعادة سلتك',
    restoredBody: 'أُعيدت إضافة العناصر المتوفرة إلى سلتك. يمكنك إتمام طلبك متى شئت.',
    skippedTitle: 'بعض العناصر غير متوفرة',
    soldOut: 'نفد المخزون',
    unavailable: 'غير متوفر',
    limit: 'حد',
    viewCart: 'الذهاب إلى السلة',
    continue: 'متابعة التصفح',
  },
  en: {
    restoring: 'Restoring your cart…',
    invalidTitle: 'Recovery link not found',
    invalidBody: 'This link is invalid or has expired. You can still browse the store and start a new cart.',
    orderedTitle: 'This cart was already used',
    orderedBody: 'An order was placed with this cart. You can continue browsing the store.',
    dismissedTitle: 'This cart was dismissed',
    dismissedBody: 'The store owner removed this cart. You can continue browsing the store.',
    unavailableTitle: 'Nothing is available right now',
    unavailableBody: 'Every item in this cart is sold out or no longer available. Please browse the store.',
    restoredTitle: 'Your cart is restored',
    restoredBody: 'The available items from your cart were added. You can checkout whenever you are ready.',
    skippedTitle: 'Some items are no longer available',
    soldOut: 'sold out',
    unavailable: 'unavailable',
    limit: 'limit',
    viewCart: 'Go to cart',
    continue: 'Continue browsing',
  },
} as const;

const MESSAGES: Record<string, keyof typeof COPY.ar> = {
  RECOVERY_ORDERED: 'orderedTitle',
  RECOVERY_DISMISSED: 'dismissedTitle',
  RECOVERY_UNAVAILABLE: 'unavailableTitle',
  RECOVERY_INVALID: 'invalidTitle',
} as const;

const BODIES: Record<string, keyof typeof COPY.ar> = {
  RECOVERY_ORDERED: 'orderedBody',
  RECOVERY_DISMISSED: 'dismissedBody',
  RECOVERY_UNAVAILABLE: 'unavailableBody',
  RECOVERY_INVALID: 'invalidBody',
} as const;

export function RecoveryClient({
  locale,
  slug,
  token,
  storeUrl,
}: {
  locale: Locale;
  slug: string;
  token: string;
  storeUrl: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<'loading' | 'done' | 'error'>('loading');
  const [result, setResult] = useState<Result | null>(null);
  const started = useRef(false);
  const copy = (locale === 'ar' ? COPY.ar : COPY.en) as typeof COPY.ar;

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    fetch(`/api/storefront/${slug}/cart/recover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then((response) => response.json().catch(() => null))
      .then((data: any | null) => {
        if (!data) {
          setResult({ ok: false, code: 'RECOVERY_INVALID' });
          setState('error');
          return;
        }
        if (data.ok) {
          setResult({ ok: true, skipped: data.skipped ?? [] });
          setState('done');
          const skipped = data.skipped ?? [];
          const delay = skipped.length > 0 ? 2600 : 900;
          window.setTimeout(() => router.replace(`/${locale}/s/${slug}/cart`), delay);
          return;
        }
        const code = typeof data.message === 'string' && data.message in MESSAGES ? data.message : 'RECOVERY_INVALID';
        setResult({ ok: false, code });
        setState('error');
      })
      .catch(() => {
        setResult({ ok: false, code: 'RECOVERY_INVALID' });
        setState('error');
      });
  }, [locale, slug, token, router]);

  if (state === 'loading') {
    return (
      <Center>
        <Loader2 className="size-6 animate-spin" style={{ color: 'var(--st-primary)' }} />
        <p className="mt-3 text-sm" style={{ color: 'var(--st-muted)' }}>
          {copy.restoring}
        </p>
      </Center>
    );
  }

  if (state === 'error') {
    const code = result && !result.ok ? result.code : 'RECOVERY_INVALID';
    const key = MESSAGES[code] ?? 'invalidTitle';
    const bodyKey = BODIES[code] ?? 'invalidBody';
    return (
      <Center>
        <span className="grid size-12 place-items-center rounded-full bg-rose-500/10">
          <AlertTriangle className="size-6" style={{ color: 'var(--st-danger, #b91c1c)' }} />
        </span>
        <h1 className="mt-4 text-xl font-semibold">{copy[key]}</h1>
        <p className="mt-2 max-w-md text-sm leading-6" style={{ color: 'var(--st-muted)' }}>
          {copy[bodyKey]}
        </p>
        <Link
          href={storeUrl}
          className="mt-6 inline-flex h-10 items-center rounded-[var(--st-radius)] px-6 text-sm font-medium"
          style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
        >
          {copy.continue}
        </Link>
      </Center>
    );
  }

  const skipped = result && result.ok ? result.skipped : [];
  return (
    <Center>
      <span className="grid size-12 place-items-center rounded-full" style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}>
        <ShoppingBag className="size-6" />
      </span>
      <h1 className="mt-4 text-xl font-semibold">{copy.restoredTitle}</h1>
      <p className="mt-2 text-sm" style={{ color: 'var(--st-muted)' }}>
        {copy.restoredBody}
      </p>
      {skipped.length > 0 ? (
        <div className="mt-4 w-full max-w-md rounded-[var(--st-radius)] border p-4 text-start" style={{ borderColor: 'var(--st-border)' }}>
          <p className="text-xs font-medium" style={{ color: 'var(--st-muted)' }}>
            {copy.skippedTitle}
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {skipped.map((item) => (
              <li key={item.productId ?? item.name}>
                {item.name} — {item.reason === 'OUT_OF_STOCK' ? copy.soldOut : item.reason === 'LIMIT' ? copy.limit : copy.unavailable}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <Link
        href={`/${locale}/s/${slug}/cart`}
        className="mt-6 inline-flex h-10 items-center rounded-[var(--st-radius)] px-6 text-sm font-medium"
        style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
      >
        {copy.viewCart}
      </Link>
      <Link href={storeUrl} className="mt-3 text-xs underline" style={{ color: 'var(--st-muted)' }}>
        {copy.continue}
      </Link>
    </Center>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center px-4 py-16"
      style={{ backgroundColor: 'var(--st-bg, #fff)' }}
    >
      <div className="w-full max-w-md text-center">{children}</div>
    </div>
  );
}