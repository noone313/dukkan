'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Loader2, ShoppingBag } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { useTheme } from '@dukkan/ui/themes';

interface SkippedItem {
  productId?: string;
  name: string;
  reason: string;
}

type Result =
  | { ok: true; skipped: SkippedItem[] }
  | { ok: false; code: string };

const COPY_KEYS = {
  restoring: 'storefront.recovery.restoring',
  invalidTitle: 'storefront.recovery.invalidTitle',
  invalidBody: 'storefront.recovery.invalidBody',
  orderedTitle: 'storefront.recovery.orderedTitle',
  orderedBody: 'storefront.recovery.orderedBody',
  dismissedTitle: 'storefront.recovery.dismissedTitle',
  dismissedBody: 'storefront.recovery.dismissedBody',
  unavailableTitle: 'storefront.recovery.unavailableTitle',
  unavailableBody: 'storefront.recovery.unavailableBody',
  restoredTitle: 'storefront.recovery.restoredTitle',
  restoredBody: 'storefront.recovery.restoredBody',
  skippedTitle: 'storefront.recovery.skippedTitle',
  soldOut: 'storefront.recovery.soldOut',
  unavailable: 'storefront.recovery.unavailable',
  limit: 'storefront.recovery.limit',
  viewCart: 'storefront.recovery.viewCart',
  continue: 'storefront.recovery.continue',
} as const;

const MESSAGES: Record<string, keyof typeof COPY_KEYS> = {
  RECOVERY_ORDERED: 'orderedTitle',
  RECOVERY_DISMISSED: 'dismissedTitle',
  RECOVERY_UNAVAILABLE: 'unavailableTitle',
  RECOVERY_INVALID: 'invalidTitle',
} as const;

const BODIES: Record<string, keyof typeof COPY_KEYS> = {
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
  const { t: st } = useTheme();
  const [state, setState] = useState<'loading' | 'done' | 'error'>('loading');
  const [result, setResult] = useState<Result | null>(null);
  const started = useRef(false);
  const copy = Object.fromEntries(
    Object.entries(COPY_KEYS).map(([k, key]) => [k, st(key)]),
  ) as Record<string, string>;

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