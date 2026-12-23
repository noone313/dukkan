'use client';
import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Field,
  Input,
  Modal,
  Select,
  Spinner,
  TableShell,
  Th,
  Td,
  Textarea,
  EmptyState,
  useToast,
} from '@dukkan/ui';
import { Download, RefreshCw, Save, Upload } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { errorMessage } from '@/lib/errors';
import { useI18n } from '@/components/i18n-provider';
import type { StoreTextItem, StoreTextsData } from '@/lib/types';

type Locale = 'ar' | 'en';

const GROUP_ALL = 'all';

interface RowEdit {
  value: string;
  dirty: boolean;
  saved: boolean;
}

export function StoreTextsClient({
  locale,
  storeId,
  storeSlug,
  canEdit,
  initial,
}: {
  locale: Locale;
  storeId: string;
  storeSlug: string;
  canEdit: boolean;
  initial: StoreTextsData;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const { toast } = useToast();

  const [viewLocale, setViewLocale] = useState<Locale>(initial.locale as Locale);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string>(GROUP_ALL);
  const [edits, setEdits] = useState<Map<string, RowEdit>>(new Map());
  const [busy, setBusy] = useState(false);
  const [resetAllOpen, setResetAllOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importBusy, setImportBusy] = useState(false);

  const groups = useMemo(
    () => [
      'general',
      'header',
      'hero',
      'home',
      'product',
      'cart',
      'checkout',
      'tracking',
      'footer',
      'messages',
      'search',
    ],
    [],
  );

  const items = useMemo(() => {
    let list = initial.items.filter((it) => {
      const matchQ =
        !query ||
        it.key.toLowerCase().includes(query.toLowerCase()) ||
        it.descriptionAr.toLowerCase().includes(query.toLowerCase()) ||
        it.defaultAr.toLowerCase().includes(query.toLowerCase()) ||
        it.defaultEn.toLowerCase().includes(query.toLowerCase());
      const matchG = group === GROUP_ALL || it.group === group;
      return matchQ && matchG;
    });
    list.sort((a, b) => a.key.localeCompare(b.key));
    return list;
  }, [initial.items, query, group]);

  const dirtyCount = useMemo(() => {
    let n = 0;
    for (const e of edits.values()) if (e.dirty) n++;
    return n;
  }, [edits]);

  const setEdit = (key: string, value: string) => {
    setEdits((prev) => {
      const next = new Map(prev);
      next.set(key, { value, dirty: true, saved: false });
      return next;
    });
  };

  const resetEdit = useCallback((key: string) => {
    setEdits((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  }, []);

  const applyChanges = async (changes: { key: string; value: string; locale: Locale }[]) => {
    setBusy(true);
    try {
      await clientFetch<{ ok: boolean; updated: number }>('/merchant/store-texts', {
        method: 'PUT',
        storeId,
        body: changes,
      });
      toast(t('storeTexts.saved'), 'success');
    } catch (err) {
      toast(errorMessage(String(err), t), 'error');
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const saveRow = async (key: string) => {
    const row = edits.get(key);
    if (!row || !row.dirty) return;
    await applyChanges([{ key, value: row.value, locale: viewLocale }]);
    setEdits((prev) => {
      const next = new Map(prev);
      next.set(key, { ...row, dirty: false, saved: true });
      return next;
    });
  };

  const saveAll = async () => {
    const changes: { key: string; value: string; locale: Locale }[] = [];
    for (const [key, row] of edits) {
      if (row.dirty) changes.push({ key, value: row.value, locale: viewLocale });
    }
    if (changes.length === 0) return;
    await applyChanges(changes);
    setEdits((prev) => {
      const next = new Map(prev);
      for (const { key } of changes) {
        const row = next.get(key);
        if (row) next.set(key, { ...row, dirty: false, saved: true });
      }
      return next;
    });
  };

  const resetRow = async (key: string) => {
    setBusy(true);
    try {
      await clientFetch<{ ok: boolean }>(`/merchant/store-texts?key=${encodeURIComponent(key)}&locale=${encodeURIComponent(viewLocale)}`, {
        method: 'DELETE',
        storeId,
      });
      toast(t('common.deleted'), 'success');
    } catch (err) {
      toast(errorMessage(String(err), t), 'error');
    } finally {
      setBusy(false);
      resetEdit(key);
    }
  };

  const resetAll = async () => {
    setBusy(true);
    try {
      await clientFetch<{ ok: boolean; resetCount: number }>('/merchant/store-texts/reset', {
        method: 'POST',
        storeId,
        body: { confirm: true },
      });
      toast(t('common.deleted'), 'success');
      setResetAllOpen(false);
      setEdits(new Map());
    } catch (err) {
      toast(errorMessage(String(err), t), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = () => {
    const payload = {
      locale: viewLocale,
      storeId,
      items: items.map((it) => ({ key: it.key, value: it.current ?? it.defaultValue })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `store-texts-${storeSlug}-${viewLocale}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async () => {
    if (!importText.trim()) return;
    setImportBusy(true);
    try {
      const parsed = JSON.parse(importText);
      const items = parsed.items;
      if (!Array.isArray(items)) throw new Error('Invalid format');
      const changes = items.map((it: { key: string; value: string }) => ({
        key: it.key,
        value: String(it.value ?? ''),
        locale: viewLocale,
      }));
      await applyChanges(changes);
      setImportOpen(false);
      setImportText('');
    } catch (err) {
      toast(errorMessage(String(err), t), 'error');
    } finally {
      setImportBusy(false);
    }
  };

  if (items.length === 0) {
    return (
      <Card className="mt-4">
        <CardContent className="p-8 text-center">
          <EmptyState title={t('storeTexts.empty')} />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{t('storeTexts.title')}</h2>
          <p className="text-sm text-muted-foreground">{t('storeTexts.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setViewLocale('ar')}
            className={`px-3 text-xs ${viewLocale === 'ar' ? 'bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:bg-secondary/60'}`}
          >
            {t('storeTexts.tabAr')}
          </Button>
          <Button
            onClick={() => setViewLocale('en')}
            className={`px-3 text-xs ${viewLocale === 'en' ? 'bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:bg-secondary/60'}`}
          >
            {t('storeTexts.tabEn')}
          </Button>
          <Button onClick={handleExport} size="sm">
            <Download className="size-3.5 mr-1.5" /> {t('storeTexts.exportJson')}
          </Button>
          <Button variant="outline" onClick={() => setImportOpen(true)} size="sm">
            <Upload className="size-3.5 mr-1.5" /> {t('storeTexts.importJson')}
          </Button>
        </div>
      </div>

      <Card className="min-w-0">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{t('storeTexts.title')}</CardTitle>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Field label={t('storeTexts.search')}>
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('storeTexts.search')}
                className="w-40 text-xs sm:w-48"
              />
            </Field>
            <Field label={t('storeTexts.group')}>
              <Select value={group} onChange={(e) => setGroup(e.target.value ?? GROUP_ALL)} className="max-w-full">
                <option key={GROUP_ALL} value={GROUP_ALL}>{t('storeTexts.allGroups')}</option>
                {groups.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </Select>
            </Field>
          </div>
        </CardHeader>
        <CardContent className="min-w-0 p-0">
          <TableShell className="max-w-full rounded-none border-0">
              <thead>
                <tr>
                  <Th className="max-w-[220px]">{t('storeTexts.key')}</Th>
                  <Th>{t('storeTexts.description')}</Th>
                  <Th className="max-w-[170px]">{t('storeTexts.defaultAr')}</Th>
                  <Th className="max-w-[170px]">{t('storeTexts.defaultEn')}</Th>
                  <Th className="max-w-[200px]">{t('storeTexts.current')}</Th>
                  <Th className="max-w-[120px]">{t('common.actions')}</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const edit = edits.get(item.key);
                  const currentValue = edit ? edit.value : item.current ?? item.defaultValue;
                  const isDirty = Boolean(edit?.dirty);
                  const isOverridden = item.isOverridden || isDirty || Boolean(edit?.saved);
                  return (
                    <tr key={item.key}>
                      <Td className="font-mono text-xs text-muted-foreground truncate max-w-[220px]">
                        {item.key}
                      </Td>
                      <Td className="text-xs text-muted-foreground truncate max-w-[260px]">
                        {item.descriptionAr}
                      </Td>
                      <Td className="text-xs text-muted-foreground truncate max-w-[170px]">
                        {item.defaultAr}
                      </Td>
                      <Td className="text-xs text-muted-foreground truncate max-w-[170px]">
                        {item.defaultEn}
                      </Td>
                      <Td>
                        <Input
                          value={currentValue}
                          onChange={(e) => setEdit(item.key, e.target.value)}
                          placeholder={item.defaultValue}
                          disabled={!canEdit}
                          className="h-8 text-xs bg-background w-full"
                        />
                        {item.placeholders && (
                          <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            {item.placeholders.join(', ')}
                          </span>
                        )}
                      </Td>
                      <Td>
                        <div className="flex items-center gap-1">
                          {isOverridden ? (
                            <Badge tone="pending" data-testid="storeTexts-badge-modified">
                              {t('storeTexts.modified')}
                            </Badge>
                          ) : (
                            <Badge tone="default">{t('storeTexts.notModified')}</Badge>
                          )}
                          {canEdit && (
                            <>
                              <Button
                                size="sm"
                                aria-label={t('storeTexts.save')}
                                data-testid="storeTexts-btn-save"
                                onClick={() => saveRow(item.key)}
                                disabled={!isDirty || busy}
                                className="p-1 text-[10px]"
                              >
                                <Save className="size-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                aria-label={t('storeTexts.reset')}
                                data-testid="storeTexts-btn-reset"
                                onClick={() => resetRow(item.key)}
                                disabled={!isOverridden || busy}
                                className="p-1 text-[10px] text-muted-foreground"
                              >
                                <RefreshCw className="size-3" />
                              </Button>
                            </>
                          )}
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
          </TableShell>
        </CardContent>
      </Card>

      {dirtyCount > 0 && (
        <div className="flex items-center justify-between gap-2">
          <Badge tone="default">{t('storeTexts.modified')}: {dirtyCount}</Badge>
          <Button onClick={saveAll} disabled={busy} className="ml-auto">
            {busy ? <Spinner className="size-3.5" /> : <Save className="size-3.5" />}{' '}
            {t('storeTexts.save')}
          </Button>
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button variant="outline" onClick={() => setResetAllOpen(true)} disabled={busy}>
          {t('storeTexts.resetAll')}
        </Button>
        <Button onClick={() => router.push(`/${locale}/dashboard/settings?store=${storeSlug}`)} size="sm">
          {t('common.back')}
        </Button>
      </div>

      <ConfirmDialog
        open={resetAllOpen}
        onClose={() => setResetAllOpen(false)}
        onConfirm={resetAll}
        title={t('storeTexts.resetAll')}
        message={t('storeTexts.confirmResetAll')}
        confirmLabel={t('common.reset')}
        loading={busy}
      />

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title={t('storeTexts.importJson')}>
        <p className="text-sm text-muted-foreground mb-4">{t('storeTexts.importJson')}</p>
        <Field label="JSON">
          <Textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            className="h-32 text-xs font-mono"
            placeholder='{"items":[{"key":"storefront.hero.tagline","value":"سوقي اليومي"}]}'
          />
        </Field>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setImportOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={handleImport} disabled={importBusy}>
            {importBusy ? <Spinner className="size-3.5" /> : <Save className="size-3.5" />}{' '}
            {t('storeTexts.importJson')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
