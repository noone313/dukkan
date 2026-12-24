'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Locale } from '@dukkan/i18n';
import { useTheme } from '@dukkan/ui/themes';

export function OrderLookup({
  base,
  locale,
  initialNumber,
}: {
  base: string;
  locale: Locale;
  initialNumber?: string;
}) {
  const router = useRouter();
  const [number, setNumber] = useState(initialNumber ?? '');
  const [email, setEmail] = useState('');
  const { t: st } = useTheme();

  const inputClass = 'h-10 w-full rounded-[var(--st-radius)] border px-3 text-sm outline-none';

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const n = number.trim().replace(/^#/, '');
        if (!n || !email.trim()) return;
        router.push(`${base}/order/${encodeURIComponent(n)}?email=${encodeURIComponent(email.trim())}`);
      }}
      className="w-full max-w-md space-y-3"
    >
      <label className="block space-y-1.5">
        <span className="text-xs" style={{ color: 'var(--st-muted)' }}>
          {st('storefront.checkout.orderNumber')}
        </span>
        <input
          value={number}
          onChange={(event) => setNumber(event.target.value)}
          inputMode="numeric"
          required
          className={inputClass}
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs" style={{ color: 'var(--st-muted)' }}>
          {st('storefront.checkout.email')}
        </span>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          dir="ltr"
          className={inputClass}
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        />
      </label>
      <button
        type="submit"
        className="h-10 w-full rounded-[var(--st-radius)] text-sm font-medium"
        style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
      >
        {st('storefront.tracking.cta')}
      </button>
    </form>
  );
}
