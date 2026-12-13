'use client';
import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  Textarea,
  useToast,
} from '@dukkan/ui';
import { ArrowDown, ArrowUp, ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { StoreSettingsData } from '@/lib/types';

type Locale = 'ar' | 'en';
type Theme = 'minimal' | 'modern' | 'luxury' | 'fresh';
type FontId = 'cairo' | 'tajawal' | 'plex' | 'inter' | 'space' | 'playfair';

const THEMES: Theme[] = ['minimal', 'modern', 'luxury', 'fresh'];
const FONTS: FontId[] = ['cairo', 'tajawal', 'plex', 'inter', 'space', 'playfair'];
const SECTIONS = ['hero', 'categories', 'featured', 'newArrivals'] as const;

const THEME_SWATCHES: Record<Theme, string[]> = {
  minimal: ['#f8fafc', '#e2e8f0', '#0f172a'],
  modern: ['#6366f1', '#ec4899', '#f8fafc'],
  luxury: ['#111114', '#c9a75a', '#f5f1e6'],
  fresh: ['#22c55e', '#fbbf24', '#f0fdf4'],
};

const FONT_LABELS: Record<FontId, string> = {
  cairo: 'Cairo',
  tajawal: 'Tajawal',
  plex: 'IBM Plex Sans Arabic',
  inter: 'Inter',
  space: 'Space Grotesk',
  playfair: 'Playfair Display',
};

export function AppearanceClient({
  locale,
  storeId,
  storeSlug,
  initial,
  canEdit,
}: {
  locale: Locale;
  storeId: string;
  storeSlug: string;
  initial: StoreSettingsData;
  canEdit: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const { toast } = useToast();
  const s = initial.settings;

  const [theme, setTheme] = useState<Theme>(s.theme);
  const [primaryColor, setPrimaryColor] = useState(s.primaryColor);
  const [fontAr, setFontAr] = useState<FontId>(s.fontAr as FontId);
  const [fontEn, setFontEn] = useState<FontId>(s.fontEn as FontId);
  const [logoUrl, setLogoUrl] = useState(s.logoUrl ?? '');
  const [heroImageUrl, setHeroImageUrl] = useState(s.heroImageUrl ?? '');
  const [hero, setHero] = useState({
    titleAr: s.heroTitleAr ?? '',
    titleEn: s.heroTitleEn ?? '',
    subtitleAr: s.heroSubtitleAr ?? '',
    subtitleEn: s.heroSubtitleEn ?? '',
  });
  const [announcement, setAnnouncement] = useState({ ar: s.announcementAr ?? '', en: s.announcementEn ?? '' });
  const [order, setOrder] = useState<string[]>(s.sectionsOrder.length ? s.sectionsOrder : [...SECTIONS]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [previewNonce, setPreviewNonce] = useState(0);
  const logoRef = useRef<HTMLInputElement>(null);
  const heroRef = useRef<HTMLInputElement>(null);

  const previewUrl = useMemo(() => {
    const params = new URLSearchParams({
      preview: '1',
      theme,
      color: primaryColor,
      fontAr,
      fontEn,
      v: String(previewNonce),
    });
    if (announcement.ar) params.set('annAr', announcement.ar);
    if (announcement.en) params.set('annEn', announcement.en);
    if (hero.titleAr) params.set('hAr', hero.titleAr);
    if (hero.titleEn) params.set('hEn', hero.titleEn);
    return `/${locale}/s/${storeSlug}?${params.toString()}`;
  }, [locale, storeSlug, theme, primaryColor, fontAr, fontEn, announcement, hero, previewNonce]);

  const uploadTo = async (kind: 'logo' | 'hero', files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setUploading(kind);
    try {
      const data = new FormData();
      data.append('file', file);
      const res = await fetch('/api/merchant/uploads', { method: 'POST', headers: { 'x-store-id': storeId }, body: data });
      if (!res.ok) throw new Error('UPLOAD_FAILED');
      const json = (await res.json()) as { media: { url: string } };
      if (kind === 'logo') setLogoUrl(json.media.url);
      else setHeroImageUrl(json.media.url);
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setUploading(null);
      if (logoRef.current) logoRef.current.value = '';
      if (heroRef.current) heroRef.current.value = '';
    }
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = [...order];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    const tmp = next[index]!;
    next[index] = next[target]!;
    next[target] = tmp;
    setOrder(next);
  };

  const save = async () => {
    setBusy(true);
    try {
      await clientFetch('/merchant/settings', {
        method: 'PATCH',
        storeId,
        body: {
          appearance: {
            theme,
            primaryColor,
            fontAr,
            fontEn,
            logoUrl: logoUrl || null,
            heroImageUrl: heroImageUrl || null,
            heroTitleAr: hero.titleAr || null,
            heroTitleEn: hero.titleEn || null,
            heroSubtitleAr: hero.subtitleAr || null,
            heroSubtitleEn: hero.subtitleEn || null,
            announcementAr: announcement.ar || null,
            announcementEn: announcement.en || null,
            sectionsOrder: order,
          },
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t('dash.appearanceTitle')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('dash.appearanceSubtitle')}</p>
        </div>
        {canEdit && (
          <Button loading={busy} onClick={save}>
            {t('common.save')}
          </Button>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>{t('dash.theme')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {THEMES.map((th) => (
                  <button
                    key={th}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setTheme(th)}
                    className={`rounded-xl border p-3 text-start transition-colors ${
                      theme === th ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:bg-secondary/40'
                    }`}
                  >
                    <div className="mb-2 flex gap-1">
                      {THEME_SWATCHES[th].map((c) => (
                        <span key={c} className="size-5 rounded-full border border-black/10" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                    <p className="text-sm font-medium">{t(`dash.theme${th[0]!.toUpperCase()}${th.slice(1)}`)}</p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.primaryColor')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-end gap-4">
              <input
                type="color"
                value={primaryColor}
                disabled={!canEdit}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="size-10 cursor-pointer rounded-md border border-border bg-transparent"
                aria-label={t('dash.primaryColor')}
              />
              <Field label="#HEX" className="w-32">
                <Input
                  dir="ltr"
                  value={primaryColor}
                  disabled={!canEdit}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  pattern="^#[0-9a-fA-F]{6}$"
                />
              </Field>
              <div className="flex flex-wrap gap-1">
                {['#0d9488', '#6366f1', '#e11d48', '#d97706', '#16a34a', '#0f172a', '#c9a75a'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => setPrimaryColor(c)}
                    className="size-6 rounded-full border border-black/10"
                    style={{ backgroundColor: c }}
                    aria-label={c}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.fontAr')} / {t('dash.fontEn')}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label={t('dash.fontAr')}>
                <Select value={fontAr} disabled={!canEdit} onChange={(e) => setFontAr(e.target.value as FontId)}>
                  {FONTS.map((f) => (
                    <option key={f} value={f}>
                      {FONT_LABELS[f]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('dash.fontEn')}>
                <Select value={fontEn} disabled={!canEdit} onChange={(e) => setFontEn(e.target.value as FontId)}>
                  {FONTS.map((f) => (
                    <option key={f} value={f}>
                      {FONT_LABELS[f]}
                    </option>
                  ))}
                </Select>
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.logo')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              {logoUrl ? (
                <div className="relative size-16 overflow-hidden rounded-lg border border-border bg-secondary/40">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt="" className="size-full object-contain p-1" />
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl('')}
                      className="absolute end-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-black/60 text-white"
                      aria-label={t('common.delete')}
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canEdit || uploading === 'logo'}
                  onClick={() => logoRef.current?.click()}
                  className="flex size-16 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-[10px] text-muted-foreground hover:bg-secondary/40 disabled:opacity-50"
                >
                  <ImagePlus className="size-4" />
                  {uploading === 'logo' ? t('common.loading') : t('common.upload')}
                </button>
              )}
              <input
                ref={logoRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => uploadTo('logo', e.target.files)}
              />
              <p className="text-xs text-muted-foreground">{t('dash.imageUploadHint')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.hero')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('dash.heroTitleAr')}>
                  <Input dir="rtl" disabled={!canEdit} value={hero.titleAr} onChange={(e) => setHero({ ...hero, titleAr: e.target.value })} />
                </Field>
                <Field label={t('dash.heroTitleEn')}>
                  <Input dir="ltr" disabled={!canEdit} value={hero.titleEn} onChange={(e) => setHero({ ...hero, titleEn: e.target.value })} />
                </Field>
                <Field label={t('dash.heroSubtitleAr')}>
                  <Textarea
                    dir="rtl"
                    rows={2}
                    disabled={!canEdit}
                    value={hero.subtitleAr}
                    onChange={(e) => setHero({ ...hero, subtitleAr: e.target.value })}
                  />
                </Field>
                <Field label={t('dash.heroSubtitleEn')}>
                  <Textarea
                    dir="ltr"
                    rows={2}
                    disabled={!canEdit}
                    value={hero.subtitleEn}
                    onChange={(e) => setHero({ ...hero, subtitleEn: e.target.value })}
                  />
                </Field>
              </div>
              <Field label={t('dash.heroImage')}>
                <div className="flex flex-wrap items-center gap-2">
                  {heroImageUrl && (
                    <div className="relative h-20 w-32 overflow-hidden rounded-lg border border-border bg-secondary/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={heroImageUrl} alt="" className="size-full object-cover" />
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => setHeroImageUrl('')}
                          className="absolute end-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-black/60 text-white"
                          aria-label={t('common.delete')}
                        >
                          <Trash2 className="size-3" />
                        </button>
                      )}
                    </div>
                  )}
                  {canEdit && !heroImageUrl && (
                    <Button type="button" variant="outline" size="sm" loading={uploading === 'hero'} onClick={() => heroRef.current?.click()}>
                      <ImagePlus className="size-3.5" /> {t('common.upload')}
                    </Button>
                  )}
                  <input
                    ref={heroRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => uploadTo('hero', e.target.files)}
                  />
                </div>
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('sf.announcementFallback')}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label={t('dash.announcementAr')}>
                <Input dir="rtl" disabled={!canEdit} value={announcement.ar} onChange={(e) => setAnnouncement({ ...announcement, ar: e.target.value })} />
              </Field>
              <Field label={t('dash.announcementEn')}>
                <Input dir="ltr" disabled={!canEdit} value={announcement.en} onChange={(e) => setAnnouncement({ ...announcement, en: e.target.value })} />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.sectionsOrder')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {order.map((key, i) => (
                <div key={key} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
                  <span className="text-xs text-muted-foreground">{i + 1}</span>
                  <span className="flex-1 text-sm">{t(`dash.shopSections.${key}`)}</span>
                  <Button type="button" variant="ghost" size="sm" disabled={!canEdit || i === 0} onClick={() => move(i, -1)} aria-label={t('dash.moveUp')}>
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={!canEdit || i === order.length - 1}
                    onClick={() => move(i, 1)}
                    aria-label={t('dash.moveDown')}
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="lg:sticky lg:top-20">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{t('dash.preview')}</span>
                <Button type="button" variant="ghost" size="sm" onClick={() => setPreviewNonce((n) => n + 1)} aria-label={t('dash.refreshPreview')}>
                  <RefreshCw className="size-3.5" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-2">
              <div className="overflow-hidden rounded-lg border border-border bg-background">
                <iframe key={previewNonce} src={previewUrl} title={t('dash.preview')} className="h-[640px] w-full" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
