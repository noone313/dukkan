'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import type { Locale } from '@dukkan/i18n';
import { createTranslator } from '@/lib/i18n';
import { fmtDate, fmtMoney } from '@/lib/format';
import { useTheme } from '@dukkan/ui/themes';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
}

interface OrderRow {
  id: string;
  number: number;
  status: string;
  total: string;
  currency: string;
  createdAt: string;
  paymentMethod: string;
  itemCount: number;
}

interface AddressRow {
  id: string;
  label: string;
  city: string;
  street: string;
  phone: string | null;
  isDefault: boolean;
}

const input =
  'h-10 w-full rounded-[var(--st-radius)] border px-3 text-sm outline-none';

export function AccountClient({
  slug,
  base,
  locale,
  customer,
  storeName,
}: {
  slug: string;
  base: string;
  locale: Locale;
  customer: Customer | null;
  storeName: string;
}) {
  const t = useMemo(() => createTranslator(locale), [locale]);
  const router = useRouter();

  if (!customer) return <AuthPanel slug={slug} locale={locale} storeName={storeName} />;

  return <AccountDashboard slug={slug} base={base} locale={locale} customer={customer} t={t} onLogout={() => router.refresh()} />;
}

function AuthPanel({ slug, locale, storeName }: { slug: string; locale: Locale; storeName: string }) {
  const router = useRouter();
  const t = useMemo(() => createTranslator(locale), [locale]);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/storefront/${slug}/account/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'login' ? { email, password } : { email, password, name, phone: phone || undefined },
        ),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setError(
          body.message === 'EMAIL_TAKEN'
            ? t('errors.emailTaken')
            : body.message === 'INVALID_CREDENTIALS'
              ? t('errors.invalidCredentials')
              : body.message === 'PASSWORD_TOO_SHORT'
                ? t('errors.weakPassword')
                : t('errors.generic'),
        );
        return;
      }
      router.refresh();
    } catch {
      setError(t('errors.generic'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-center text-xl font-semibold">
        {mode === 'login' ? t('sf.accountLogin') : t('sf.accountRegister', { store: storeName })}
      </h1>
      <div className="mt-4 flex rounded-[var(--st-radius)] border p-1 text-sm" style={{ borderColor: 'var(--st-border)' }}>
        {(['login', 'register'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setMode(key);
              setError('');
            }}
            className="flex-1 rounded-md py-1.5 font-medium"
            style={
              mode === key
                ? { backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }
                : { color: 'var(--st-muted)' }
            }
          >
            {key === 'login' ? t('sf.signIn') : t('sf.signUp')}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-5 space-y-3">
        {mode === 'register' ? (
          <input
            required
            minLength={2}
            placeholder={t('sf.fullName')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={input}
            style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
          />
        ) : null}
        <input
          required
          type="email"
          placeholder={t('sf.email')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          dir="ltr"
          className={input}
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        />
        {mode === 'register' ? (
          <input
            placeholder={t('sf.phone')}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            dir="ltr"
            className={input}
            style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
          />
        ) : null}
        <input
          required
          type="password"
          minLength={mode === 'register' ? 8 : 1}
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          dir="ltr"
          className={input}
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        />
        {error ? <p className="text-xs text-red-600">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-[var(--st-radius)] text-sm font-medium disabled:opacity-60"
          style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          {mode === 'login' ? t('sf.signIn') : t('sf.signUp')}
        </button>
      </form>
    </div>
  );
}

function AccountDashboard({
  slug,
  base,
  locale,
  customer,
  t,
  onLogout,
}: {
  slug: string;
  base: string;
  locale: Locale;
  customer: Customer;
  t: ReturnType<typeof createTranslator>;
  onLogout: () => void;
}) {
  const { t: st } = useTheme();
  const [tab, setTab] = useState<'orders' | 'addresses' | 'profile'>('orders');
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [addresses, setAddresses] = useState<AddressRow[] | null>(null);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    const res = await fetch(`/api/storefront/${slug}/account/orders`, { cache: 'no-store' });
    if (res.ok) setOrders(((await res.json()) as { items: OrderRow[] }).items);
    else setError(t('errors.unauthorized'));
  }, [slug, t]);

  const loadAddresses = useCallback(async () => {
    const res = await fetch(`/api/storefront/${slug}/account/addresses`, { cache: 'no-store' });
    if (res.ok) setAddresses(((await res.json()) as { items: AddressRow[] }).items);
    else setError(t('errors.unauthorized'));
  }, [slug, t]);

  useEffect(() => {
    if (tab === 'orders' && orders === null) void loadOrders();
    if (tab === 'addresses' && addresses === null) void loadAddresses();
  }, [tab, orders, addresses, loadOrders, loadAddresses]);

  async function logout() {
    await fetch(`/api/storefront/${slug}/account/logout`, { method: 'POST' });
    window.dispatchEvent(new Event('dukkan:cart'));
    onLogout();
  }

  const tabs = [
    { key: 'orders' as const, label: t('sf.myOrders') },
    { key: 'addresses' as const, label: t('sf.addresses') },
    { key: 'profile' as const, label: t('sf.profile') },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{t('sf.myAccount')}</h1>
          <p className="text-sm" style={{ color: 'var(--st-muted)' }}>
            {customer.name} · <span dir="ltr">{customer.email}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="rounded-[var(--st-radius)] border px-4 py-2 text-sm"
          style={{ borderColor: 'var(--st-border)' }}
        >
          {t('sf.logout')}
        </button>
      </div>

      <div className="mt-5 flex gap-1 border-b" style={{ borderColor: 'var(--st-border)' }}>
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className="-mb-px border-b-2 px-4 py-2 text-sm"
            style={
              tab === item.key
                ? { borderColor: 'var(--st-primary)', color: 'var(--st-primary)', fontWeight: 600 }
                : { borderColor: 'transparent', color: 'var(--st-muted)' }
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}

      {tab === 'orders' ? (
        <div className="mt-5 space-y-2">
          {orders === null ? (
            <LoadingRow />
          ) : orders.length === 0 ? (
            <Empty text={t('sf.noOrders')} />
          ) : (
            orders.map((order) => (
              <Link
                key={order.id}
                href={`${base}/order/${order.number}?email=${encodeURIComponent(customer.email)}`}
                className="flex items-center justify-between gap-3 rounded-[var(--st-radius)] border px-4 py-3 text-sm hover:opacity-80"
                style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
              >
                <div>
                  <p className="font-mono font-medium" dir="ltr">
                    #{order.number}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--st-muted)' }}>
                    {fmtDate(order.createdAt, locale, true)} · {order.itemCount} {st('storefront.account.item')}
                  </p>
                </div>
                <div className="text-end">
                  <p className="font-medium">{fmtMoney(order.total, order.currency, locale)}</p>
                  <p className="text-xs" style={{ color: 'var(--st-primary)' }}>
                    {t(`status.${order.status}`)}
                  </p>
                </div>
              </Link>
            ))
          )}
        </div>
      ) : null}

      {tab === 'addresses' ? (
        <AddressesPanel
          slug={slug}
          locale={locale}
          t={t}
          addresses={addresses}
          reload={loadAddresses}
          setAddresses={setAddresses}
        />
      ) : null}

      {tab === 'profile' ? <ProfilePanel slug={slug} locale={locale} t={t} customer={customer} onSaved={onLogout} /> : null}
    </div>
  );
}

function AddressesPanel({
  slug,
  locale,
  t,
  addresses,
  reload,
  setAddresses,
}: {
  slug: string;
  locale: Locale;
  t: ReturnType<typeof createTranslator>;
  addresses: AddressRow[] | null;
  reload: () => Promise<void>;
  setAddresses: (rows: AddressRow[]) => void;
}) {
  const { t: st } = useTheme();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [city, setCity] = useState('');
  const [street, setStreet] = useState('');
  const [phone, setPhone] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/storefront/${slug}/account/addresses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: label || undefined, city, street, phone: phone || undefined, isDefault }),
      });
      if (!res.ok) throw new Error('failed');
      setOpen(false);
      setLabel('');
      setCity('');
      setStreet('');
      setPhone('');
      setIsDefault(false);
      await reload();
    } catch {
      setError(t('errors.generic'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm(st('storefront.account.deleteAddressConfirm'))) return;
    const res = await fetch(`/api/storefront/${slug}/account/addresses/${id}`, { method: 'DELETE' });
    if (res.ok && addresses) setAddresses(addresses.filter((a) => a.id !== id));
  }

  return (
    <div className="mt-5 space-y-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 text-sm font-medium"
        style={{ color: 'var(--st-primary)' }}
      >
        <Plus className="size-4" />
        {t('sf.addAddress')}
      </button>

      {open ? (
        <form
          onSubmit={add}
          className="grid gap-3 rounded-[var(--st-radius)] border p-4 sm:grid-cols-2"
          style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
        >
          <input
            placeholder={st('storefront.account.labelPlaceholder')}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className={input}
            style={{ borderColor: 'var(--st-border)' }}
          />
          <input
            placeholder={t('sf.city')}
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className={input}
            style={{ borderColor: 'var(--st-border)' }}
          />
          <input
            placeholder={t('sf.street')}
            required
            minLength={3}
            value={street}
            onChange={(e) => setStreet(e.target.value)}
            className={`${input} sm:col-span-2`}
            style={{ borderColor: 'var(--st-border)' }}
          />
          <input
            placeholder={t('sf.phone')}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            dir="ltr"
            className={input}
            style={{ borderColor: 'var(--st-border)' }}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="accent-[var(--st-primary)]"
            />
            {t('sf.defaultAddress')}
          </label>
          {error ? <p className="text-xs text-red-600 sm:col-span-2">{error}</p> : null}
          <div className="flex gap-2 sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--st-radius)] px-4 text-sm font-medium disabled:opacity-60"
              style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
            >
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : null}
              {st('storefront.general.save')}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-9 rounded-[var(--st-radius)] border px-4 text-sm"
              style={{ borderColor: 'var(--st-border)' }}
            >
              {st('storefront.general.cancel')}
            </button>
          </div>
        </form>
      ) : null}

      {addresses === null ? (
        <LoadingRow />
      ) : addresses.length === 0 ? (
        <Empty text={t('sf.noAddresses')} />
      ) : (
        addresses.map((address) => (
          <div
            key={address.id}
            className="flex items-start justify-between gap-3 rounded-[var(--st-radius)] border px-4 py-3 text-sm"
            style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
          >
            <div>
              <p className="font-medium">
                {address.label}
                {address.isDefault ? (
                  <span
                    className="ms-2 rounded px-1.5 py-0.5 text-[10px] font-medium"
                    style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
                  >
                    {t('sf.defaultAddress')}
                  </span>
                ) : null}
              </p>
              <p style={{ color: 'var(--st-muted)' }}>
                {address.street} — {address.city}
              </p>
              {address.phone ? (
                <p dir="ltr" className="text-xs" style={{ color: 'var(--st-muted)' }}>
                  {address.phone}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => void remove(address.id)}
              className="grid size-8 place-items-center rounded-md text-red-600 hover:bg-red-50"
              aria-label={t('sf.remove')}
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))
      )}
    </div>
  );
}

function ProfilePanel({
  slug,
  locale,
  t,
  customer,
  onSaved,
}: {
  slug: string;
  locale: Locale;
  t: ReturnType<typeof createTranslator>;
  customer: Customer;
  onSaved: () => void;
}) {
  const { t: st } = useTheme();
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone ?? '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch(`/api/storefront/${slug}/account/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone: phone || undefined, ...(password ? { password } : {}) }),
      });
      if (!res.ok) throw new Error('failed');
      setPassword('');
      setMessage(st('storefront.account.saved'));
      onSaved();
    } catch {
      setError(t('errors.generic'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-5 max-w-md space-y-3">
      <input
        required
        minLength={2}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t('sf.fullName')}
        className={input}
        style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
      />
      <input
        value={customer.email}
        disabled
        dir="ltr"
        className={`${input} opacity-60`}
        style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
      />
      <input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder={t('sf.phone')}
        dir="ltr"
        className={input}
        style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        minLength={8}
        placeholder={t('sf.updatePassword')}
        dir="ltr"
        className={input}
        style={{ borderColor: 'var(--st-border)', backgroundColor: 'var(--st-card)' }}
      />
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      {message ? <p className="text-xs" style={{ color: 'var(--st-primary)' }}>{message}</p> : null}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-10 items-center gap-2 rounded-[var(--st-radius)] px-5 text-sm font-medium disabled:opacity-60"
        style={{ backgroundColor: 'var(--st-primary)', color: 'var(--st-primary-fg)' }}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : null}
        {t('sf.saveProfile')}
      </button>
    </form>
  );
}

function LoadingRow() {
  return (
    <div className="flex items-center gap-2 py-6 text-sm" style={{ color: 'var(--st-muted)' }}>
      <Loader2 className="size-4 animate-spin" />
      …
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div
      className="rounded-[var(--st-radius)] border px-4 py-10 text-center text-sm"
      style={{ borderColor: 'var(--st-border)', color: 'var(--st-muted)' }}
    >
      {text}
    </div>
  );
}
