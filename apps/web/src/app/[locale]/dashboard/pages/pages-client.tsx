'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, ConfirmDialog, Field, Input, Modal, Switch, Textarea, useToast } from '@dukkan/ui';
import { FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { PageRow } from '@/lib/types';

type Locale = 'ar' | 'en';

const empty = { slug: '', titleAr: '', titleEn: '', bodyAr: '', bodyEn: '', isPublished: true };

export function PagesClient({
  locale,
  storeId,
  initial,
}: {
  locale: Locale;
  storeId: string;
  initial: PageRow[];
}) {
  const { t } = useI18n();
  const router = useRouter();
  const { toast } = useToast();
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PageRow | null>(null);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<PageRow | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };
  const openEdit = (p: PageRow) => {
    setEditing(p);
    setForm({
      slug: p.slug,
      titleAr: p.titleAr,
      titleEn: p.titleEn,
      bodyAr: p.bodyAr,
      bodyEn: p.bodyEn,
      isPublished: p.isPublished,
    });
    setOpen(true);
  };

  const save = async () => {
    setBusy(true);
    const payload = {
      slug: form.slug.trim().toLowerCase(),
      titleAr: form.titleAr.trim(),
      titleEn: form.titleEn.trim(),
      bodyAr: form.bodyAr,
      bodyEn: form.bodyEn,
      isPublished: form.isPublished,
    };
    try {
      if (editing) {
        const res = await clientFetch<{ page: PageRow }>(`/merchant/pages/${editing.id}`, {
          method: 'PATCH',
          storeId,
          body: payload,
        });
        setRows((prev) => prev.map((p) => (p.id === editing.id ? res.page : p)));
      } else {
        const res = await clientFetch<{ page: PageRow }>('/merchant/pages', { method: 'POST', storeId, body: payload });
        setRows((prev) => [res.page, ...prev]);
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
      await clientFetch(`/merchant/pages/${confirm.id}`, { method: 'DELETE', storeId });
      setRows((prev) => prev.filter((p) => p.id !== confirm.id));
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
          <h1 className="text-xl font-semibold tracking-tight">{t('dash.pagesTitle')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('dash.pagesSubtitle')}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" /> {t('dash.addPage')}
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.pageSlug')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.titleAr')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('dash.titleEn')}</th>
              <th className="px-4 py-2.5 text-start font-medium">{t('common.status')}</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-border last:border-0 hover:bg-secondary/30">
                <td className="px-4 py-3 font-mono text-xs" dir="ltr">
                  /{p.slug}
                </td>
                <td className="px-4 py-3">{p.titleAr}</td>
                <td className="px-4 py-3" dir="ltr">
                  {p.titleEn}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={p.isPublished ? 'active' : 'draft'}>{t(p.isPublished ? 'dash.published' : 'status.draft')}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(p)} aria-label={t('common.edit')}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirm(p)} aria-label={t('common.delete')}>
                      <Trash2 className="size-3.5 text-danger" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-14 text-center">
                  <FileText className="mx-auto mb-2 size-7 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">{t('dash.noPages')}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? t('common.edit') : t('dash.addPage')} wide>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t('dash.pageSlug')}>
              <Input
                dir="ltr"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="about-us"
              />
            </Field>
            <Field label={t('dash.titleAr')}>
              <Input dir="rtl" value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} />
            </Field>
            <Field label={t('dash.titleEn')}>
              <Input dir="ltr" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('dash.bodyAr')}>
              <Textarea dir="rtl" rows={8} value={form.bodyAr} onChange={(e) => setForm({ ...form, bodyAr: e.target.value })} />
            </Field>
            <Field label={t('dash.bodyEn')}>
              <Textarea dir="ltr" rows={8} value={form.bodyEn} onChange={(e) => setForm({ ...form, bodyEn: e.target.value })} />
            </Field>
          </div>
          <label className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm">
            <span>{t('dash.published')}</span>
            <Switch checked={form.isPublished} onChange={(v) => setForm({ ...form, isPublished: v })} />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              loading={busy}
              onClick={save}
              disabled={!form.slug.trim() || !form.titleAr.trim() || !form.titleEn.trim()}
            >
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
        title={t('dash.deletePageConfirm')}
        confirmLabel={t('common.delete')}
      />
    </div>
  );
}
