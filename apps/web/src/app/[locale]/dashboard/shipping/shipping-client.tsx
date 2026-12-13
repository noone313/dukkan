'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, ConfirmDialog, Field, Input, Modal, Switch, useToast } from '@dukkan/ui';
import { Pencil, Plus, Trash2, Truck } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { fmtMoney } from '@/lib/format';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { ShippingRow } from '@/lib/types';

type Locale = 'ar' | 'en';

const empty = { nameAr: '', nameEn: '', fee: '0', isActive: true, sortOrder: '0' };

export function ShippingClient({
  locale,
  storeId,
  currency,
  initial,
}: {
  locale: Locale;
  storeId: string;
  currency: string;
  initial: ShippingRow[];
}) {
  const { t } = useI18n();
  const router = useRouter();
  const { toast } = useToast();
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ShippingRow | null>(null);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<ShippingRow | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };
  const openEdit = (m: ShippingRow) => {
    setEditing(m);
    setForm({
      nameAr: m.nameAr,
      nameEn: m.nameEn,
      fee: String(Number(m.fee)),
      isActive: m.isActive,
      sortOrder: String(m.sortOrder),
    });
    setOpen(true);
  };

  const save = async () => {
    setBusy(true);
    const payload = {
      nameAr: form.nameAr.trim(),
      nameEn: form.nameEn.trim(),
      fee: Number(form.fee) || 0,
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
    };
    try {
      if (editing) {
        const res = await clientFetch<{ method: ShippingRow }>(`/merchant/shipping/${editing.id}`, {
          method: 'PATCH',
          storeId,
          body: payload,
        });
        setRows((prev) => prev.map((m) => (m.id === editing.id ? res.method : m)));
      } else {
        const res = await clientFetch<{ method: ShippingRow }>('/merchant/shipping', { method: 'POST', storeId, body: payload });
        setRows((prev) => [...prev, res.method]);
      }
      toast(t('common.saved'));
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await clientFetch(`/merchant/shipping/${confirm.id}`, { method: 'DELETE', storeId });
      setRows((prev) => prev.filter((m) => m.id !== confirm.id));
      toast(t('common.deleted'));
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t('dash.shippingTitle')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('dash.shippingSubtitle')}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" /> {t('dash.addShipping')}
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-2.5 text-start font-medium">{t('common.name')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.fee')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('common.status')}</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                <td className="px-4 py-3">
                  <p className="font-medium">{locale === 'ar' ? m.nameAr : m.nameEn}</p>
                  <p className="text-xs text-muted-foreground">{locale === 'ar' ? m.nameEn : m.nameAr}</p>
                </td>
                <td className="px-4 py-3">{fmtMoney(m.fee, currency, locale)}</td>
                <td className="px-4 py-3">
                  <Badge tone={m.isActive ? 'active' : 'draft'}>{t(m.isActive ? 'status.active' : 'status.draft')}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(m)} aria-label={t('common.edit')}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirm(m)} aria-label={t('common.delete')}>
                      <Trash2 className="size-3.5 text-danger" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-14 text-center">
                  <Truck className="mx-auto mb-2 size-7 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">{t('dash.noShipping')}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? t('common.edit') : t('dash.addShipping')}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('dash.categoryNameAr')}>
              <Input dir="rtl" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
            </Field>
            <Field label={t('dash.categoryNameEn')}>
              <Input dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
            </Field>
            <Field label={`${t('dash.fee')} (${currency})`}>
              <Input type="number" min={0} step="0.01" dir="ltr" value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} />
            </Field>
            <Field label={t('dash.sortOrder')}>
              <Input
                type="number"
                min={0}
                dir="ltr"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
              />
            </Field>
          </div>
          <label className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm">
            <span>{t('dash.active')}</span>
            <Switch checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button loading={busy} onClick={save} disabled={!form.nameAr.trim() || !form.nameEn.trim()}>
              {t('common.save')}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={remove}
        loading={busy}
        title={t('common.delete')}
        confirmLabel={t('common.delete')}
      />
    </div>
  );
}
