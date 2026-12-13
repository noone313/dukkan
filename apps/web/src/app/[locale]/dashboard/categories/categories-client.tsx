'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, CardContent, ConfirmDialog, Field, Input, Modal, Select, useToast } from '@dukkan/ui';
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { CategoryRow } from '@/lib/types';

type Locale = 'ar' | 'en';

interface Node extends CategoryRow {
  children: Node[];
}

function buildTree(items: CategoryRow[]): Node[] {
  const map = new Map<string, Node>();
  items.forEach((c) => map.set(c.id, { ...c, children: [] }));
  const roots: Node[] = [];
  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) map.get(node.parentId)!.children.push(node);
    else roots.push(node);
  }
  return roots;
}

function flatten(nodes: Node[], depth = 0): { node: Node; depth: number }[] {
  return nodes.flatMap((node) => [{ node, depth }, ...flatten(node.children, depth + 1)]);
}

const emptyForm = { nameAr: '', nameEn: '', parentId: '', sortOrder: '0' };

export function CategoriesClient({
  locale,
  storeId,
  initial,
}: {
  locale: Locale;
  storeId: string;
  initial: CategoryRow[];
}) {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<CategoryRow | null>(null);

  const tree = buildTree(rows);
  const flat = flatten(tree);

  const openCreate = (parentId = '') => {
    setEditing(null);
    setForm({ ...emptyForm, parentId });
    setOpen(true);
  };
  const openEdit = (c: CategoryRow) => {
    setEditing(c);
    setForm({ nameAr: c.nameAr, nameEn: c.nameEn, parentId: c.parentId ?? '', sortOrder: String(c.sortOrder) });
    setOpen(true);
  };

  const save = async () => {
    if (!form.nameAr.trim() || !form.nameEn.trim()) return;
    setBusy(true);
    const payload = {
      nameAr: form.nameAr.trim(),
      nameEn: form.nameEn.trim(),
      parentId: form.parentId || null,
      sortOrder: Number(form.sortOrder) || 0,
    };
    try {
      if (editing) {
        await clientFetch(`/merchant/categories/${editing.id}`, { method: 'PATCH', storeId, body: payload });
        setRows((prev) =>
          prev.map((c) =>
            c.id === editing.id
              ? { ...c, ...payload, parentId: payload.parentId, sortOrder: payload.sortOrder }
              : c,
          ),
        );
      } else {
        const res = await clientFetch<{ category: CategoryRow }>('/merchant/categories', {
          method: 'POST',
          storeId,
          body: payload,
        });
        setRows((prev) => [...prev, { ...res.category, productCount: 0 }]);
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
      await clientFetch(`/merchant/categories/${confirm.id}`, { method: 'DELETE', storeId });
      setRows((prev) =>
        prev
          .filter((c) => c.id !== confirm.id)
          .map((c) => (c.parentId === confirm.id ? { ...c, parentId: null } : c)),
      );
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
          <h1 className="text-xl font-semibold tracking-tight">{t('dash.categoriesTitle')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('dash.categoriesSubtitle')}</p>
        </div>
        <Button onClick={() => openCreate()}>
          <Plus className="size-4" /> {t('dash.addCategory')}
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {flat.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
              <FolderTree className="size-8 text-muted-foreground" />
              <p className="text-sm font-medium">{t('dash.noProducts')}</p>
              <Button size="sm" onClick={() => openCreate()}>
                {t('dash.addCategory')}
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {flat.map(({ node, depth }) => (
                <li key={node.id} className="flex items-center gap-3 px-4 py-2.5" style={{ paddingInlineStart: 16 + depth * 24 }}>
                  <span className="text-sm font-medium">{locale === 'ar' ? node.nameAr : node.nameEn}</span>
                  <span className="text-xs text-muted-foreground" dir="ltr">
                    /{node.slug}
                  </span>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                    {node.productCount ?? 0} {t('dash.nav.products')}
                  </span>
                  <div className="ms-auto flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openCreate(node.id)}>
                      <Plus className="size-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(node)} aria-label={t('common.edit')}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirm(node)}
                      aria-label={t('common.delete')}
                    >
                      <Trash2 className="size-3.5 text-danger" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? t('common.edit') : t('dash.addCategory')}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('dash.categoryNameAr')}>
              <Input dir="rtl" value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
            </Field>
            <Field label={t('dash.categoryNameEn')}>
              <Input dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
            </Field>
          </div>
          <Field label={t('dash.parentCategory')}>
            <Select value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
              <option value="">{t('dash.noParent')}</option>
              {rows
                .filter((c) => c.id !== editing?.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                  </option>
                ))}
            </Select>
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
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button loading={busy} onClick={save}>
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
        title={t('dash.deleteCategoryConfirm')}
        confirmLabel={t('common.delete')}
      />
    </div>
  );
}
