'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, ConfirmDialog, Field, Input, Modal, Select, Switch, useToast } from '@dukkan/ui';
import { Pencil, Plus, TicketPercent, Trash2 } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { fmtDate, fmtMoney } from '@/lib/format';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { CouponRow } from '@/lib/types';

type Locale = 'ar' | 'en';

const empty = {
  code: '',
  type: 'percent' as 'percent' | 'fixed',
  value: '10',
  minSubtotal: '0',
  maxUses: '',
  startsAt: '',
  endsAt: '',
  isActive: true,
};

const toLocalInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function CouponsClient({
  locale,
  storeId,
  currency,
  initial,
}: {
  locale: Locale;
  storeId: string;
  currency: string;
  initial: CouponRow[];
}) {
  const { t } = useI18n();
  const router = useRouter();
  const { toast } = useToast();
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CouponRow | null>(null);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<CouponRow | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };
  const openEdit = (c: CouponRow) => {
    setEditing(c);
    setForm({
      code: c.code,
      type: c.type,
      value: String(Number(c.value)),
      minSubtotal: String(Number(c.minSubtotal)),
      maxUses: c.maxUses !== null ? String(c.maxUses) : '',
      startsAt: toLocalInput(c.startsAt),
      endsAt: toLocalInput(c.endsAt),
      isActive: c.isActive,
    });
    setOpen(true);
  };

  const save = async () => {
    setBusy(true);
    const payload = {
      code: form.code.trim().toUpperCase(),
      type: form.type,
      value: Number(form.value),
      minSubtotal: Number(form.minSubtotal) || 0,
      maxUses: form.maxUses ? Number(form.maxUses) : null,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      isActive: form.isActive,
    };
    try {
      if (editing) {
        const res = await clientFetch<{ coupon: CouponRow }>(`/merchant/coupons/${editing.id}`, {
          method: 'PATCH',
          storeId,
          body: payload,
        });
        setRows((prev) => prev.map((c) => (c.id === editing.id ? res.coupon : c)));
      } else {
        const res = await clientFetch<{ coupon: CouponRow }>('/merchant/coupons', { method: 'POST', storeId, body: payload });
        setRows((prev) => [res.coupon, ...prev]);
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
      await clientFetch(`/merchant/coupons/${confirm.id}`, { method: 'DELETE', storeId });
      setRows((prev) => prev.filter((c) => c.id !== confirm.id));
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
          <h1 className="text-xl font-semibold tracking-tight">{t('dash.couponsTitle')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('dash.couponsSubtitle')}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" /> {t('dash.addCoupon')}
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.couponCode')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.couponType')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.minSubtotal')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.usedCount')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.endsAt')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('common.status')}</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                <td className="px-4 py-3 font-mono text-xs font-medium" dir="ltr">
                  {c.code}
                </td>
                <td className="px-4 py-3">
                  {c.type === 'percent'
                    ? `${Number(c.value)}%`
                    : fmtMoney(c.value, currency, locale)}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{fmtMoney(c.minSubtotal, currency, locale)}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {c.usedCount}
                  {c.maxUses !== null ? ` / ${c.maxUses}` : ''}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{c.endsAt ? fmtDate(c.endsAt, locale) : t('dash.unlimited')}</td>
                <td className="px-4 py-3">
                  <Badge tone={c.isActive ? 'active' : 'draft'}>{t(c.isActive ? 'status.active' : 'status.draft')}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(c)} aria-label={t('common.edit')}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirm(c)} aria-label={t('common.delete')}>
                      <Trash2 className="size-3.5 text-danger" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center">
                  <TicketPercent className="mx-auto mb-2 size-7 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">{t('dash.noCoupons')}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? t('common.edit') : t('dash.addCoupon')} wide>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('dash.couponCode')}>
              <Input
                dir="ltr"
                className="font-mono uppercase"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="SUMMER10"
              />
            </Field>
            <Field label={t('dash.couponType')}>
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as 'percent' | 'fixed' })}>
                <option value="percent">{t('dash.percent')}</option>
                <option value="fixed">{t('dash.fixed')}</option>
              </Select>
            </Field>
            <Field label={form.type === 'percent' ? `${t('dash.value')} %` : `${t('dash.value')} (${currency})`}>
              <Input type="number" step="0.01" min={0} dir="ltr" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
            </Field>
            <Field label={`${t('dash.minSubtotal')} (${currency})`}>
              <Input
                type="number"
                step="0.01"
                min={0}
                dir="ltr"
                value={form.minSubtotal}
                onChange={(e) => setForm({ ...form, minSubtotal: e.target.value })}
              />
            </Field>
            <Field label={t('dash.maxUses')} hint={t('dash.unlimited')}>
              <Input
                type="number"
                min={1}
                dir="ltr"
                value={form.maxUses}
                onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
              />
            </Field>
            <Field label={t('dash.active')}>
              <div className="flex h-9 items-center">
                <Switch checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} />
              </div>
            </Field>
            <Field label={t('dash.startsAt')}>
              <Input type="datetime-local" dir="ltr" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
            </Field>
            <Field label={t('dash.endsAt')}>
              <Input type="datetime-local" dir="ltr" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button loading={busy} onClick={save} disabled={!form.code.trim() || !form.value}>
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
        title={t('dash.deleteCouponConfirm')}
        confirmLabel={t('common.delete')}
      />
    </div>
  );
}
