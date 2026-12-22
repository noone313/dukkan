'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loader2, PackageSearch, Search } from 'lucide-react';
import { normalizeIraqiPhone } from '@dukkan/shared';
import type { Locale } from '@dukkan/i18n';
import { createTranslator } from '@/lib/i18n';
import { fmtDate, fmtMoney } from '@/lib/format';

interface LookupItem {
  nameAr: string;
  nameEn: string;
  qty: number;
  variant: { nameAr: string; nameEn: string } | null;
}

interface LookupOrder {
  number: number;
  trackingCode: string;
  status: string;
  total: string;
  currency: string;
  paymentMethod: string;
  createdAt: string;
  items: LookupItem[];
  timeline: { type: string; createdAt: string }[];
}

type LookupState = 'idle' | 'loading' | 'success' | 'notfound' | 'ratelimited' | 'error';

const STATUS_TYPES = new Set(['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded']);
const inputClass =
  'h-12 w-full rounded-[var(--st-radius)] border border-[var(--st-border)] bg-[var(--st-bg)] px-3.5 text-base text-[var(--st-fg)] outline-none transition-colors placeholder:text-[var(--st-muted)] focus:border-[var(--st-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--st-primary)]';

export function TrackLookupClient({
  slug,
  base,
  locale,
  storeName,
  currency,
}: {
  slug: string;
  base: string;
  locale: Locale;
  storeName: string;
  currency: string;
}) {
  const t = useMemo(() => createTranslator(locale), [locale]);
  const l = (ar: string, en: string) => (locale === 'ar' ? ar : en);
  const searchParams = useSearchParams();
  const previewQuery = searchParams?.get('preview') === '1' ? `?${searchParams.toString()}` : '';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [state, setState] = useState<LookupState>('idle');
  const [orders, setOrders] = useState<LookupOrder[]>([]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFieldError('');
    if (name.trim().length < 2) {
      setFieldError(t('sf.trackLookupNameRequired'));
      return;
    }
    if (!normalizeIraqiPhone(phone)) {
      setFieldError(t('sf.trackLookupPhoneInvalid'));
      return;
    }
    setState('loading');
    setOrders([]);
    try {
      const res = await fetch(`/api/storefront/${encodeURIComponent(slug)}/orders/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() }),
      });
      if (res.status === 429) {
        setState('ratelimited');
        return;
      }
      if (res.status === 404) {
        setState('notfound');
        return;
      }
      if (!res.ok) {
        setState('error');
        return;
      }
      const data = (await res.json()) as { orders?: LookupOrder[] };
      if (!data.orders?.length) {
        setState('notfound');
        return;
      }
      setOrders(data.orders);
      setState('success');
    } catch {
      setState('error');
    }
  }

  const statusLabel = (status: string) => (STATUS_TYPES.has(status) ? t(`status.${status}`) : status);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 text-center">
        <div
          className="mx-auto mb-3 grid size-12 place-items-center rounded-full"
          style={{ backgroundColor: 'var(--st-band)', color: 'var(--st-primary)' }}
        >
          <PackageSearch className="size-6" aria-hidden />
        </div>
        <h1 className="font-[family-name:var(--st-font-display)] text-2xl font-semibold">{t('sf.trackLookupTitle')}</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--st-muted)' }}>{t('sf.trackLookupIntro')}</p>
      </div>

      <form
        onSubmit={onSubmit}
        noValidate
        className="rounded-[var(--st-radius)] border p-5 sm:p-6"
        style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
      >
        <p className="mb-4 text-xs font-medium" style={{ color: 'var(--st-muted)' }}>{storeName}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2">
            <span className="block text-sm font-medium">{t('sf.trackLookupName')}</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t('sf.trackLookupNamePlaceholder')}
              autoComplete="name"
              maxLength={120}
              className={inputClass}
              aria-invalid={fieldError === t('sf.trackLookupNameRequired')}
            />
          </label>
          <label className="block space-y-2">
            <span className="block text-sm font-medium">{t('sf.trackLookupPhone')}</span>
            <input
              type="tel"
              inputMode="tel"
              dir="ltr"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder={t('sf.trackLookupPhonePlaceholder')}
              autoComplete="tel"
              maxLength={40}
              className={`${inputClass} text-start`}
              aria-invalid={fieldError === t('sf.trackLookupPhoneInvalid')}
            />
          </label>
        </div>
        {fieldError ? (
          <p role="alert" className="mt-3 text-sm" style={{ color: 'var(--st-accent)' }}>{fieldError}</p>
        ) : null}
        <button
          type="submit"
          disabled={state === 'loading'}
          className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--st-radius)] px-6 text-base font-medium transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--st-primary)] disabled:opacity-60 sm:w-auto sm:min-w-44"
          style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
        >
          {state === 'loading' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />}
          {state === 'loading' ? t('sf.trackLookupSubmitting') : t('sf.trackLookupSubmit')}
        </button>
        <p className="mt-3 text-xs" style={{ color: 'var(--st-muted)' }}>{t('sf.trackLookupPrivacy')}</p>
      </form>

      {state === 'notfound' ? (
        <div
          role="status"
          className="mt-4 rounded-[var(--st-radius)] border p-5 text-center"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        >
          <p className="text-base font-medium">{t('sf.trackLookupNotFound')}</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--st-muted)' }}>{t('sf.trackLookupNotFoundHint')}</p>
        </div>
      ) : null}

      {state === 'ratelimited' ? (
        <div role="alert" className="mt-4 rounded-[var(--st-radius)] border p-5 text-center" style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}>
          <p className="text-base font-medium">{t('sf.trackLookupRateLimited')}</p>
        </div>
      ) : null}

      {state === 'error' ? (
        <div role="alert" className="mt-4 rounded-[var(--st-radius)] border p-5 text-center" style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}>
          <p className="text-base font-medium">{t('sf.trackLookupError')}</p>
        </div>
      ) : null}

      {state === 'success' ? (
        <section className="mt-6" aria-live="polite">
          <h2 className="mb-3 text-sm font-medium" style={{ color: 'var(--st-muted)' }}>
            {t('sf.trackLookupResults', { count: orders.length })}
          </h2>
          <ul className="space-y-4">
            {orders.map((order) => {
              const timeline = order.timeline.length
                ? order.timeline
                : [{ type: order.status, createdAt: order.createdAt }];
              const orderCurrency = order.currency || currency;
              return (
                <li
                  key={order.number}
                  className="rounded-[var(--st-radius)] border p-5"
                  style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--st-border)' }}>
                    <div>
                      <p className="text-xs" style={{ color: 'var(--st-muted)' }}>{t('sf.orderNumber')}</p>
                      <p className="font-mono text-lg font-semibold" dir="ltr">#{order.number}</p>
                      <p className="mt-0.5 text-xs" style={{ color: 'var(--st-muted)' }}>{fmtDate(order.createdAt, locale, true)}</p>
                    </div>
                    <span
                      className="inline-flex min-h-8 items-center rounded-full border px-3 text-xs font-medium"
                      style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-band)', color: 'var(--st-fg)' }}
                    >
                      {statusLabel(order.status)}
                    </span>
                  </div>

                  <div className="border-b py-4" style={{ borderColor: 'var(--st-border)' }}>
                    <p className="mb-2 text-xs font-medium" style={{ color: 'var(--st-muted)' }}>{t('sf.trackLookupItems')}</p>
                    <ul className="space-y-2 text-sm">
                      {order.items.map((item, index) => {
                        const variantName = item.variant
                          ? locale === 'ar' ? item.variant.nameAr : item.variant.nameEn
                          : '';
                        return (
                          <li key={`${order.number}-${index}`} className="flex items-start justify-between gap-3">
                            <span>
                              <span className="font-medium">{locale === 'ar' ? item.nameAr : item.nameEn}</span>
                              {variantName ? (
                                <span className="block text-xs" style={{ color: 'var(--st-muted)' }}>{variantName}</span>
                              ) : null}
                            </span>
                            <span className="shrink-0 text-xs tabular-nums" style={{ color: 'var(--st-muted)' }}>× {item.qty}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="border-b py-4" style={{ borderColor: 'var(--st-border)' }}>
                    <p className="mb-3 text-xs font-medium" style={{ color: 'var(--st-muted)' }}>{t('sf.trackLookupTimeline')}</p>
                    <ol className="flex flex-wrap gap-x-5 gap-y-2">
                      {timeline.map((event, index) => (
                        <li key={`${event.type}-${index}`} className="inline-flex items-center gap-2 text-xs">
                          <span
                            className="inline-block size-2 rounded-full"
                            style={{ backgroundColor: index === timeline.length - 1 ? 'var(--st-primary)' : 'var(--st-muted)' }}
                            aria-hidden
                          />
                          <span className="font-medium">{statusLabel(event.type)}</span>
                          <span style={{ color: 'var(--st-muted)' }}>{fmtDate(event.createdAt, locale, false)}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <dl className="grid gap-2 py-4 text-sm sm:grid-cols-2">
                    <div className="flex justify-between gap-3 sm:block">
                      <dt className="text-xs" style={{ color: 'var(--st-muted)' }}>{t('sf.trackLookupPayment')}</dt>
                      <dd>{order.paymentMethod === 'card' ? t('sf.card') : t('sf.cod')}</dd>
                    </div>
                    <div className="flex justify-between gap-3 sm:block">
                      <dt className="text-xs" style={{ color: 'var(--st-muted)' }}>{t('sf.trackLookupCode')}</dt>
                      <dd className="font-mono" dir="ltr">{order.trackingCode}</dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: 'var(--st-border)' }}>
                    <p className="text-base font-semibold">
                      <span className="text-xs font-normal" style={{ color: 'var(--st-muted)' }}>{t('sf.trackLookupTotal')}: </span>
                      {fmtMoney(order.total, orderCurrency, locale)}
                    </p>
                    <Link
                      href={`${base}/track/${encodeURIComponent(order.trackingCode)}${previewQuery}`}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--st-radius)] border px-4 text-sm font-medium transition-colors hover:border-[var(--st-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--st-primary)]"
                      style={{ borderColor: 'var(--st-border)', color: 'var(--st-fg)' }}
                    >
                      {t('sf.trackLookupDetails')}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
