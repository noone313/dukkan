'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, ConfirmDialog, Field, Input, Select, useToast } from '@dukkan/ui';
import { Copy, KeyRound, Plus, Trash2 } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { fmtDate } from '@/lib/format';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { StoreSettingsData } from '@/lib/types';

type Locale = 'ar' | 'en';

interface ApiKeyRow {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export function SettingsClient({
  locale,
  storeId,
  storeSlug,
  initial,
  apiKeys,
  canEdit,
}: {
  locale: Locale;
  storeId: string;
  storeSlug: string;
  initial: StoreSettingsData;
  apiKeys: ApiKeyRow[];
  canEdit: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const { toast } = useToast();

  const [store, setStore] = useState({
    name: initial.store.name,
    contactEmail: initial.store.contactEmail ?? '',
    contactPhone: initial.store.contactPhone ?? '',
    domain: initial.store.domain ?? '',
    currency: initial.store.currency,
    defaultLocale: initial.store.defaultLocale,
  });
  const [webhookUrl, setWebhookUrl] = useState(initial.settings.webhookUrl ?? '');
  const [busy, setBusy] = useState(false);

  const [keys, setKeys] = useState(apiKeys);
  const [keyName, setKeyName] = useState('');
  const [rawKey, setRawKey] = useState<string | null>(null);
  const [keyBusy, setKeyBusy] = useState(false);
  const [confirmKey, setConfirmKey] = useState<ApiKeyRow | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      await clientFetch('/merchant/settings', {
        method: 'PATCH',
        storeId,
        body: {
          store: {
            name: store.name.trim(),
            contactEmail: store.contactEmail.trim() || null,
            contactPhone: store.contactPhone.trim() || null,
            domain: store.domain.trim() || null,
            currency: store.currency,
            defaultLocale: store.defaultLocale,
          },
          appearance: { webhookUrl: webhookUrl.trim() || null },
        },
      });
      toast(t('dash.settingsSaved'));
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusy(false);
    }
  };

  const createKey = async () => {
    if (keyName.trim().length < 2) return;
    setKeyBusy(true);
    try {
      const res = await clientFetch<{ key: ApiKeyRow; raw: string }>('/merchant/api-keys', {
        method: 'POST',
        storeId,
        body: { name: keyName.trim() },
      });
      setKeys((prev) => [res.key, ...prev]);
      setRawKey(res.raw);
      setKeyName('');
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setKeyBusy(false);
    }
  };

  const revokeKey = async () => {
    if (!confirmKey) return;
    setKeyBusy(true);
    try {
      await clientFetch(`/merchant/api-keys/${confirmKey.id}`, { method: 'DELETE', storeId });
      setKeys((prev) => prev.filter((k) => k.id !== confirmKey.id));
      toast(t('common.deleted'));
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setKeyBusy(false);
      setConfirmKey(null);
    }
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast(t('common.copied'));
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t('dash.settingsTitle')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('dash.settingsSubtitle')}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('dash.settingsTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('dash.storeName')}>
                <Input value={store.name} disabled={!canEdit} onChange={(e) => setStore({ ...store, name: e.target.value })} />
              </Field>
              <Field label={t('dash.storeSlug')}>
                <Input dir="ltr" value={`${storeSlug}.localhost:3000`} disabled />
              </Field>
              <Field label={t('dash.contactEmail')}>
                <Input
                  type="email"
                  dir="ltr"
                  value={store.contactEmail}
                  disabled={!canEdit}
                  onChange={(e) => setStore({ ...store, contactEmail: e.target.value })}
                />
              </Field>
              <Field label={t('dash.contactPhone')}>
                <Input
                  dir="ltr"
                  value={store.contactPhone}
                  disabled={!canEdit}
                  onChange={(e) => setStore({ ...store, contactPhone: e.target.value })}
                />
              </Field>
              <Field label={t('dash.currency')}>
                <Select
                  value={store.currency}
                  disabled={!canEdit}
                  onChange={(e) => setStore({ ...store, currency: e.target.value as 'IQD' | 'USD' })}
                >
                  <option value="IQD">IQD — Iraqi Dinar</option>
                  <option value="USD">USD — US Dollar</option>
                </Select>
              </Field>
              <Field label={t('dash.defaultLocale')}>
                <Select
                  value={store.defaultLocale}
                  disabled={!canEdit}
                  onChange={(e) => setStore({ ...store, defaultLocale: e.target.value as 'ar' | 'en' })}
                >
                  <option value="ar">{t('common.arabic')}</option>
                  <option value="en">{t('common.english')}</option>
                </Select>
              </Field>
              <Field label={t('dash.domain')} hint={t('dash.domainHint')}>
                <Input
                  dir="ltr"
                  value={store.domain}
                  disabled={!canEdit}
                  onChange={(e) => setStore({ ...store, domain: e.target.value })}
                  placeholder="shop.example.com"
                />
              </Field>
              <Field label={t('dash.webhookUrl')} hint={t('dash.webhookHint')}>
                <Input
                  dir="ltr"
                  value={webhookUrl}
                  disabled={!canEdit}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://example.com/webhook"
                />
              </Field>
            </div>
            {canEdit && (
              <div className="flex justify-end">
                <Button loading={busy} onClick={save}>
                  {t('common.save')}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{initial.plan.label}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="text-muted-foreground">
                {initial.plan.id === 'free'
                  ? t('dash.planFree', { count: initial.membersCount, max: initial.plan.maxStaff ?? '∞' })
                  : t('admin.planPro')}
              </p>
              <p className="text-xs text-muted-foreground">
                {initial.plan.maxProducts === null ? t('admin.limitsUnlimited') : t('admin.limitsProducts', { count: initial.plan.maxProducts })}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="size-4" /> {t('dash.apiKeys')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">{t('dash.apiKeysHint')}</p>
              <div className="flex gap-2">
                <Input
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder={t('common.name')}
                  className="h-8 text-xs"
                />
                <Button size="sm" loading={keyBusy} onClick={createKey} disabled={keyName.trim().length < 2}>
                  <Plus className="size-3.5" />
                </Button>
              </div>
              {rawKey && (
                <div className="rounded-lg border border-primary/40 bg-primary/5 p-2">
                  <p className="mb-1 text-[11px] font-medium text-primary">{t('dash.keyCreated')}</p>
                  <div className="flex items-center gap-1">
                    <code className="flex-1 truncate text-[11px]" dir="ltr">
                      {rawKey}
                    </code>
                    <Button size="sm" variant="ghost" onClick={() => copy(rawKey)}>
                      <Copy className="size-3.5" />
                    </Button>
                  </div>
                </div>
              )}
              <div className="divide-y divide-border">
                {keys.map((k) => (
                  <div key={k.id} className="flex items-center gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{k.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground" dir="ltr">
                        {k.prefix}…
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {t('dash.lastUsed')}: {k.lastUsedAt ? fmtDate(k.lastUsedAt, locale) : t('dash.never')}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmKey(k)} aria-label={t('common.delete')}>
                      <Trash2 className="size-3.5 text-danger" />
                    </Button>
                  </div>
                ))}
                {keys.length === 0 && <p className="py-2 text-xs text-muted-foreground">—</p>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('common.status')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Badge tone={initial.store.status === 'active' ? 'active' : initial.store.status === 'pending' ? 'pending' : 'suspended'}>
                {t(`status.${initial.store.status}`)}
              </Badge>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmKey}
        onClose={() => setConfirmKey(null)}
        onConfirm={revokeKey}
        loading={keyBusy}
        title={t('dash.revokeKeyConfirm')}
        confirmLabel={t('common.delete')}
      />
    </div>
  );
}
