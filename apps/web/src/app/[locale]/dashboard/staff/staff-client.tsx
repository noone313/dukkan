'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, ConfirmDialog, Field, Input, Modal, Select, useToast } from '@dukkan/ui';
import { Copy, Plus, Trash2, UserCog } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { StaffRow } from '@/lib/types';

type Locale = 'ar' | 'en';

export function StaffClient({
  locale,
  storeId,
  canManage,
  initial,
}: {
  locale: Locale;
  storeId: string;
  canManage: boolean;
  initial: StaffRow[];
}) {
  const { t } = useI18n();
  const router = useRouter();
  const { toast } = useToast();
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'merchant_staff' as 'merchant_owner' | 'merchant_staff' });
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<StaffRow | null>(null);
  const [generated, setGenerated] = useState<{ email: string; password: string } | null>(null);

  const invite = async () => {
    setBusy(true);
    try {
      const res = await clientFetch<{ member: StaffRow; generatedPassword?: string }>('/merchant/staff', {
        method: 'POST',
        storeId,
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password ? form.password : undefined,
          role: form.role,
        },
      });
      setRows((prev) => [...prev, { ...res.member, createdAt: new Date().toISOString() }]);
      toast(t('dash.staffAdded'));
      setOpen(false);
      if (res.generatedPassword) setGenerated({ email: res.member.email, password: res.generatedPassword });
      setForm({ name: '', email: '', password: '', role: 'merchant_staff' });
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (m: StaffRow, role: 'merchant_owner' | 'merchant_staff') => {
    try {
      await clientFetch(`/merchant/staff/${m.id}`, { method: 'PATCH', storeId, body: { role } });
      setRows((prev) => prev.map((x) => (x.id === m.id ? { ...x, role } : x)));
      toast(t('common.updated'));
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    }
  };

  const remove = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await clientFetch(`/merchant/staff/${confirm.id}`, { method: 'DELETE', storeId });
      setRows((prev) => prev.filter((x) => x.id !== confirm.id));
      toast(t('common.deleted'));
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const copyPassword = async () => {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(generated.password);
      toast(t('common.copied'));
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t('dash.staffTitle')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('dash.staffSubtitle')}</p>
        </div>
        {canManage && (
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" /> {t('dash.addStaff')}
          </Button>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.customer')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.role')}</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                <td className="px-4 py-3">
                  <p className="font-medium">{m.name}</p>
                  <p className="text-xs text-muted-foreground" dir="ltr">
                    {m.email}
                  </p>
                </td>
                <td className="px-4 py-3">
                  {canManage && m.role !== 'merchant_owner' ? (
                    <Select
                      value={m.role}
                      onChange={(e) => changeRole(m, e.target.value as 'merchant_owner' | 'merchant_staff')}
                      className="h-8 w-36"
                    >
                      <option value="merchant_staff">{t('dash.staffRole')}</option>
                      <option value="merchant_owner">{t('dash.owner')}</option>
                    </Select>
                  ) : (
                    <Badge tone={m.role === 'merchant_owner' ? 'paid' : 'draft'}>
                      {t(m.role === 'merchant_owner' ? 'dash.owner' : 'dash.staffRole')}
                    </Badge>
                  )}
                </td>
                <td className="px-4 py-3">
                  {canManage && m.role !== 'merchant_owner' && (
                    <div className="flex justify-end">
                      <Button variant="ghost" size="sm" onClick={() => setConfirm(m)} aria-label={t('common.delete')}>
                        <Trash2 className="size-3.5 text-danger" />
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-14 text-center">
                  <UserCog className="mx-auto mb-2 size-7 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">{t('common.noResults')}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t('dash.addStaff')}>
        <div className="space-y-4">
          <Field label={t('auth.fullName')}>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label={t('common.email')}>
            <Input type="email" dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label={t('auth.password')} hint={t('common.optional')}>
            <Input
              type="password"
              dir="ltr"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>
          <Field label={t('dash.role')}>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as typeof form.role })}>
              <option value="merchant_staff">{t('dash.staffRole')}</option>
              <option value="merchant_owner">{t('dash.owner')}</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button loading={busy} onClick={invite} disabled={!form.name.trim() || !form.email.trim()}>
              {t('common.create')}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!generated} onClose={() => setGenerated(null)} title={t('dash.staffAdded')}>
        <p className="mb-3 text-sm text-muted-foreground">{t('dash.keyCreated')}</p>
        <div className="mb-4 rounded-lg border border-border bg-secondary/40 p-3">
          <p className="text-xs text-muted-foreground" dir="ltr">
            {generated?.email}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <code className="flex-1 truncate text-sm font-semibold" dir="ltr">
              {generated?.password}
            </code>
            <Button size="sm" variant="outline" onClick={copyPassword}>
              <Copy className="size-3.5" /> {t('common.copy')}
            </Button>
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={() => setGenerated(null)}>{t('common.close')}</Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={remove}
        loading={busy}
        title={t('dash.removeStaffConfirm')}
        confirmLabel={t('common.delete')}
      />
    </div>
  );
}
