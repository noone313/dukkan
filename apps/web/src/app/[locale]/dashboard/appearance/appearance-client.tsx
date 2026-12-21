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
import { THEMES, THEME_SCHEMAS } from '@dukkan/ui/themes';
import { THEME_IDS, type ThemeId } from '@dukkan/shared';
import { ThemeOptionsCard } from './theme-options';
import { THEME_CATEGORY, THEME_CATEGORY_LABELS, type ThemeCategory } from './theme-catalog';
import type { ThemeDefinition } from '@dukkan/ui/themes';
import { clientFetch } from '@/lib/api-client';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import { defaultWhatsappTemplates, resolveTemplates, templateLabel, WHATSAPP_KEYS, type WhatsAppTemplates } from '@/lib/whatsapp';
import type { StoreSettingsData } from '@/lib/types';

type Locale = 'ar' | 'en';
type FontId =
  | 'nunito'
  | 'notoNaskh'
  | 'amiri'
  | 'alexandria'
  | 'readex'
  | 'cairo'
  | 'tajawal'
  | 'plex'
  | 'cormorant'
  | 'manrope'
  | 'fraunces'
  | 'playfair'
  | 'space'
  | 'inter'
  | 'dmSans';

const SECTIONS = ['hero', 'categories', 'featured', 'newArrivals'] as const;

const FONT_LABELS: Record<FontId, string> = {
  cairo: 'Cairo',
  tajawal: 'Tajawal',
  plex: 'IBM Plex Sans Arabic',
  inter: 'Inter',
  space: 'Space Grotesk',
  playfair: 'Playfair Display',
  cormorant: 'Cormorant Garamond',
  notoNaskh: 'Noto Naskh Arabic',
  manrope: 'Manrope',
  amiri: 'Amiri',
  nunito: 'Nunito',
  alexandria: 'Alexandria',
  readex: 'Readex Pro',
  dmSans: 'DM Sans',
  fraunces: 'Fraunces',
};

const RADIUS_OPTIONS: { id: string; labelAr: string; labelEn: string; preview: string }[] = [
  { id: 'sharp', labelAr: 'حاد', labelEn: 'Sharp', preview: 'rounded-[2px]' },
  { id: 'soft', labelAr: 'ناعم', labelEn: 'Soft', preview: 'rounded-[10px]' },
  { id: 'round', labelAr: 'دائري', labelEn: 'Round', preview: 'rounded-[18px]' },
];

const MOTION_OPTIONS = [
  { id: 'full', labelAr: 'كامل', labelEn: 'Full' },
  { id: 'reduced', labelAr: 'مخفّض', labelEn: 'Reduced' },
  { id: 'off', labelAr: 'إيقاف', labelEn: 'Off' },
];

const THEME_ORDER: ThemeId[] = [...THEME_IDS];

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

  const [theme, setTheme] = useState<ThemeId>(s.theme as ThemeId);
  // FIX: per-theme appearance options state initialized from storeSettings.themeOptions
  const [themeOptions, setThemeOptions] = useState<Record<string, Record<string, unknown>>>(s.themeOptions ?? {});
  // FIX: parse options for whichever theme is active
  const activeOpts = useMemo(() => {
    const schema = THEME_SCHEMAS[theme];
    if (!schema) return {} as Record<string, unknown>;
    const parsed = schema.safeParse(themeOptions[theme] ?? {});
    return (parsed.success ? parsed.data : schema.parse({})) as Record<string, unknown>;
  }, [theme, themeOptions]);
  const [primaryColor, setPrimaryColor] = useState(s.primaryColor);
  const [accentColor, setAccentColor] = useState(s.accentColor ?? '');
  const [radiusStyle, setRadiusStyle] = useState<'sharp' | 'soft' | 'round'>(s.radiusStyle ?? 'soft');
  const [motionLevel, setMotionLevel] = useState<'full' | 'reduced' | 'off'>(s.motionLevel ?? 'full');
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
  const [templates, setTemplates] = useState<WhatsAppTemplates>(() =>
    resolveTemplates(s.whatsappTemplates, locale),
  );
  const templateDefaults = defaultWhatsappTemplates(locale);
  const [order, setOrder] = useState<string[]>(s.sectionsOrder.length ? s.sectionsOrder : [...SECTIONS]);
  const [hidden, setHidden] = useState<string[]>(s.hiddenSections ?? []);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [previewNonce, setPreviewNonce] = useState(0);
  const logoRef = useRef<HTMLInputElement>(null);
  const heroRef = useRef<HTMLInputElement>(null);

  const [themeCategory, setThemeCategory] = useState<'all' | ThemeCategory>('all');
  const activeTheme = THEMES[theme] ?? THEMES.meridian!;
  const cards = THEME_ORDER.filter((id) => themeCategory === 'all' || THEME_CATEGORY[id] === themeCategory).map(
    (id) => ({ id, theme: THEMES[id] as ThemeDefinition }),
  );

  const previewUrl = useMemo(() => {
    const params = new URLSearchParams({
      preview: '1',
      theme,
      color: primaryColor,
      radius: radiusStyle,
      motion: motionLevel,
      fontAr,
      fontEn,
      hidden: hidden.join(','),
      v: String(previewNonce),
    });
    if (accentColor) params.set('accent', accentColor);
    if (announcement.ar) params.set('annAr', announcement.ar);
    if (announcement.en) params.set('annEn', announcement.en);
    if (hero.titleAr) params.set('hAr', hero.titleAr);
    if (hero.titleEn) params.set('hEn', hero.titleEn);
    if (hero.subtitleAr) params.set('hsAr', hero.subtitleAr);
    if (hero.subtitleEn) params.set('hsEn', hero.subtitleEn);
    // FIX: forward active theme option values to the live preview
    for (const [key, val] of Object.entries(activeOpts)) {
      if (typeof val === 'string' || typeof val === 'boolean') params.set(key, String(val));
    }
    return `/${locale}/s/${storeSlug}?${params.toString()}`;
  }, [locale, storeSlug, theme, primaryColor, accentColor, radiusStyle, motionLevel, fontAr, fontEn, hidden, announcement, hero, activeOpts, previewNonce]);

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

  const toggleHidden = (key: string) =>
    setHidden((h) => (h.includes(key) ? h.filter((x) => x !== key) : [...h, key]));

  const pickTheme = (id: ThemeId) => {
    // Selecting a template does not touch the merchant's colours or fonts;
    // applying the template identity is an explicit action below.
    setTheme(id);
  };

  const applyThemeIdentity = () => {
    const next = THEMES[theme];
    if (!next) return;
    setPrimaryColor(next.palette.primary[0]!);
    setAccentColor(next.tokens.accent);
    setFontAr(next.fonts.ar[0] as FontId);
    setFontEn(next.fonts.en[0] as FontId);
    setPreviewNonce((nonce) => nonce + 1);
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
            accentColor: accentColor || null,
            radiusStyle,
            motionLevel,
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
            whatsappTemplates: templates,
            sectionsOrder: order,
            hiddenSections: hidden,
            themeOptions,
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

  const arLabel = (ar: string, en: string) => (locale === 'ar' ? ar : en);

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
              <CardTitle>{arLabel('القالب', 'Template')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {(['all', 'formal', 'modern', 'sector'] as const).map((category) => {
                  const count =
                    category === 'all'
                      ? THEME_ORDER.length
                      : THEME_ORDER.filter((id) => THEME_CATEGORY[id] === category).length;
                  const active = themeCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setThemeCategory(category)}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border text-muted-foreground hover:bg-secondary/40'
                      }`}
                    >
                      {category === 'all'
                        ? arLabel('الكل', 'All')
                        : arLabel(THEME_CATEGORY_LABELS[category].ar, THEME_CATEGORY_LABELS[category].en)}
                      <span className="tabular-nums opacity-70">{count}</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {cards.map(({ id, theme: def }) => (
                  <button
                    key={id}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => pickTheme(id)}
                    className={`rounded-xl border p-4 text-start transition-all ${
                      theme === id ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:bg-secondary/40'
                    }`}
                  >
                    <div className="mb-3 flex items-center gap-1.5">
                      <span className="size-6 rounded-full border border-black/10" style={{ backgroundColor: def.tokens.bg }} />
                      <span className="size-6 rounded-full border border-black/10" style={{ backgroundColor: def.palette.primary[0] }} />
                      <span className="size-6 rounded-full border border-black/10" style={{ backgroundColor: def.tokens.accent }} />
                      <span className="ms-auto rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                        {arLabel(THEME_CATEGORY_LABELS[THEME_CATEGORY[id]].ar, THEME_CATEGORY_LABELS[THEME_CATEGORY[id]].en)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold">{def.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                      {locale === 'ar' ? def.tagline.ar : def.tagline.en}
                    </p>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border p-3">
                <p className="text-xs text-muted-foreground">
                  {arLabel(
                    'ألوان المتجر المحفوظة قد تختلف عن هوية القالب المختار.',
                    'Your saved store colours may differ from the selected template identity.',
                  )}
                </p>
                <Button type="button" variant="outline" size="sm" disabled={!canEdit} onClick={applyThemeIdentity}>
                  {arLabel('استخدم ألوان وخطوط هذا الثيم', "Use this theme's colours and fonts")}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{arLabel('ألوان القالب', 'Template colors')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <p className="mb-2 text-xs text-muted-foreground">{arLabel('اللون الأساسي', 'Primary')}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {activeTheme.palette.primary.map((c) => (
                    <button
                      key={c}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => setPrimaryColor(c)}
                      className={`size-8 rounded-full border-2 ${primaryColor === c ? 'border-foreground' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                      aria-label={c}
                    />
                  ))}
                  <input
                    type="color"
                    value={primaryColor}
                    disabled={!canEdit}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="size-8 cursor-pointer rounded-full border border-border bg-transparent"
                    aria-label={arLabel('لون مخصص', 'Custom color')}
                  />
                  <Input
                    dir="ltr"
                    value={primaryColor}
                    disabled={!canEdit}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-28"
                    pattern="^#[0-9a-fA-F]{6}$"
                  />
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs text-muted-foreground">{arLabel('لون التمييز', 'Accent')}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {activeTheme.palette.accent.map((c) => (
                    <button
                      key={c}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => setAccentColor(c)}
                      className={`size-8 rounded-full border-2 ${accentColor === c ? 'border-foreground' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                      aria-label={c}
                    />
                  ))}
                  <input
                    type="color"
                    value={accentColor || activeTheme.tokens.accent}
                    disabled={!canEdit}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="size-8 cursor-pointer rounded-full border border-border bg-transparent"
                    aria-label={arLabel('لون مخصص', 'Custom color')}
                  />
                  <Input
                    dir="ltr"
                    value={accentColor}
                    placeholder={activeTheme.tokens.accent}
                    disabled={!canEdit}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-28"
                  />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {arLabel('نُصحّح تباين النص تلقائياً لتبقى القراءة مريحة ومطابقة لمعايير WCAG AA.', 'Text contrast is corrected automatically to keep WCAG AA readability.')}
              </p>
            </CardContent>
          </Card>

          {/* FIX: schema-driven options card for the active theme (meridian, gallery, market, journal, boutique) */}
          <ThemeOptionsCard
            theme={theme}
            value={activeOpts}
            disabled={!canEdit}
            arLabel={arLabel}
            onChange={(next) => setThemeOptions((prev) => ({ ...prev, [theme]: next }))}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{arLabel('الخطوط', 'Typography')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Field label={t('dash.fontAr')}>
                  <Select value={fontAr} disabled={!canEdit} onChange={(e) => setFontAr(e.target.value as FontId)}>
                    {activeTheme.fonts.ar.map((f) => (
                      <option key={f} value={f}>{FONT_LABELS[f as FontId] ?? f}</option>
                    ))}
                  </Select>
                </Field>
                <Field label={t('dash.fontEn')}>
                  <Select value={fontEn} disabled={!canEdit} onChange={(e) => setFontEn(e.target.value as FontId)}>
                    {activeTheme.fonts.en.map((f) => (
                      <option key={f} value={f}>{FONT_LABELS[f as FontId] ?? f}</option>
                    ))}
                  </Select>
                </Field>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{arLabel('الحواف والحركة', 'Corners & motion')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="mb-2 text-xs text-muted-foreground">{arLabel('استدارة الحواف', 'Corner style')}</p>
                  <div className="flex gap-2">
                    {RADIUS_OPTIONS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        disabled={!canEdit}
                        onClick={() => setRadiusStyle(r.id as 'sharp' | 'soft' | 'round')}
                        className={`flex-1 border-2 border-border px-3 py-2 text-xs ${r.preview} ${
                          radiusStyle === r.id ? 'border-primary bg-primary/5 font-medium text-primary' : ''
                        }`}
                      >
                        {locale === 'ar' ? r.labelAr : r.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs text-muted-foreground">{arLabel('مستوى الحركة', 'Motion level')}</p>
                  <div className="flex gap-2">
                    {MOTION_OPTIONS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={!canEdit}
                        onClick={() => setMotionLevel(m.id as 'full' | 'reduced' | 'off')}
                        className={`flex-1 rounded-md border px-3 py-2 text-xs ${
                          motionLevel === m.id ? 'border-primary bg-primary/5 font-medium text-primary' : 'border-border'
                        }`}
                      >
                        {locale === 'ar' ? m.labelAr : m.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{arLabel('الشعار وصورة الغلاف', 'Logo & hero image')}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-4">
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
                  {uploading === 'logo' ? t('common.loading') : arLabel('شعار', 'Logo')}
                </button>
              )}
              <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadTo('logo', e.target.files)} />

              {heroImageUrl ? (
                <div className="relative h-16 w-28 overflow-hidden rounded-lg border border-border bg-secondary/40">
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
              ) : (
                <Button type="button" variant="outline" size="sm" disabled={!canEdit || uploading === 'hero'} loading={uploading === 'hero'} onClick={() => heroRef.current?.click()}>
                  <ImagePlus className="size-3.5" /> {arLabel('صورة الغلاف', 'Hero image')}
                </Button>
              )}
              <input ref={heroRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadTo('hero', e.target.files)} />
              <p className="w-full text-xs text-muted-foreground">{t('dash.imageUploadHint')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{arLabel('نصوص الواجهة', 'Storefront copy')}</CardTitle>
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
                  <Textarea dir="rtl" rows={2} disabled={!canEdit} value={hero.subtitleAr} onChange={(e) => setHero({ ...hero, subtitleAr: e.target.value })} />
                </Field>
                <Field label={t('dash.heroSubtitleEn')}>
                  <Textarea dir="ltr" rows={2} disabled={!canEdit} value={hero.subtitleEn} onChange={(e) => setHero({ ...hero, subtitleEn: e.target.value })} />
                </Field>
                <Field label={t('dash.announcementAr')}>
                  <Input dir="rtl" disabled={!canEdit} value={announcement.ar} onChange={(e) => setAnnouncement({ ...announcement, ar: e.target.value })} />
                </Field>
                <Field label={t('dash.announcementEn')}>
                  <Input dir="ltr" disabled={!canEdit} value={announcement.en} onChange={(e) => setAnnouncement({ ...announcement, en: e.target.value })} />
                </Field>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.whatsappTemplatesTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground">{t('dash.whatsappTemplatesHint')}</p>
              {WHATSAPP_KEYS.map((key) => (
                <div key={key} className="space-y-2 rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{templateLabel(locale, key)}</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={!canEdit}
                      onClick={() => setTemplates({ ...templates, [key]: templateDefaults[key] })}
                    >
                      {t('dash.resetTemplate')}
                    </Button>
                  </div>
                  <Field label={t('dash.languageAr')}>
                    <Textarea
                      dir="rtl"
                      rows={3}
                      disabled={!canEdit}
                      value={templates[key]?.ar ?? ''}
                      onChange={(e) =>
                        setTemplates({ ...templates, [key]: { ...templates[key], ar: e.target.value } })
                      }
                    />
                  </Field>
                  <Field label={t('dash.languageEn')}>
                    <Textarea
                      dir="ltr"
                      rows={3}
                      disabled={!canEdit}
                      value={templates[key]?.en ?? ''}
                      onChange={(e) =>
                        setTemplates({ ...templates, [key]: { ...templates[key], en: e.target.value } })
                      }
                    />
                  </Field>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.sectionsOrder')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {order.map((key, i) => {
                const isHidden = hidden.includes(key);
                return (
                  <div key={key} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
                    <input
                      type="checkbox"
                      checked={!isHidden}
                      disabled={!canEdit}
                      onChange={() => toggleHidden(key)}
                      aria-label={arLabel('إظهار القسم', 'Show section')}
                    />
                    <span className="flex-1 text-sm">{t(`dash.shopSections.${key}`)}</span>
                    <Button type="button" variant="ghost" size="sm" disabled={!canEdit || i === 0} onClick={() => move(i, -1)} aria-label={t('dash.moveUp')}>
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button type="button" variant="ghost" size="sm" disabled={!canEdit || i === order.length - 1} onClick={() => move(i, 1)} aria-label={t('dash.moveDown')}>
                      <ArrowDown className="size-3.5" />
                    </Button>
                  </div>
                );
              })}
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
