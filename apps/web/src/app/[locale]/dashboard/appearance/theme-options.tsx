'use client';

// FIX: schema-driven theme options card, shared by meridian/gallery/market (no copy-paste per theme)
import { Card, CardContent, CardHeader, CardTitle, Field, Select } from '@dukkan/ui';
import type { ThemeId } from '@dukkan/shared';

// FLAG: option labels stay manual by design (localized UI copy); Record<ThemeId, ...> makes a missing card a type error.
type OptionsTheme = ThemeId;

interface OptionField {
  key: string;
  kind: 'select' | 'toggle';
  ar: string;
  en: string;
  choices?: Array<{ value: string; ar: string; en: string }>;
}

interface OptionsCardDef {
  titleAr: string;
  titleEn: string;
  testId: string;
  fields: OptionField[];
}

const CARDS: Record<OptionsTheme, OptionsCardDef> = {
  meridian: {
    titleAr: 'خيارات قالب Meridian',
    titleEn: 'Meridian template options',
    testId: 'meridian-options-card',
    fields: [
      {
        key: 'productView',
        kind: 'select',
        ar: 'عرض صفحة المنتج',
        en: 'Product page layout',
        choices: [
          { value: 'split', ar: 'مقسّم (عمودين)', en: 'Split (2 columns)' },
          { value: 'full', ar: 'عرض كامل', en: 'Full width' },
        ],
      },
      { key: 'showFilters', kind: 'toggle', ar: 'إظهار شريط الفلاتر', en: 'Show category filters' },
      { key: 'showReviews', kind: 'toggle', ar: 'إظهار تقييمات العملاء', en: 'Show customer reviews' },
    ],
  },
  gallery: {
    titleAr: 'خيارات قالب Gallery',
    titleEn: 'Gallery template options',
    testId: 'gallery-options-card',
    fields: [
      {
        key: 'gridMode',
        kind: 'select',
        ar: 'شكل الشبكة',
        en: 'Grid layout',
        choices: [
          { value: 'uniform', ar: 'موحّد', en: 'Uniform' },
          { value: 'masonry', ar: 'ماسونري (أعمدة)', en: 'Masonry' },
        ],
      },
      {
        key: 'imageRatio',
        kind: 'select',
        ar: 'نسبة صورة المنتج',
        en: 'Product image ratio',
        choices: [
          { value: '4:5', ar: '4:5', en: '4:5' },
          { value: '1:1', ar: '1:1', en: '1:1' },
          { value: '3:4', ar: '3:4', en: '3:4' },
        ],
      },
      {
        key: 'priceVisibility',
        kind: 'select',
        ar: 'إظهار السعر',
        en: 'Price visibility',
        choices: [
          { value: 'always', ar: 'دائماً', en: 'Always' },
          { value: 'hover', ar: 'عند المرور', en: 'On hover' },
        ],
      },
    ],
  },
  market: {
    titleAr: 'خيارات قالب Market',
    titleEn: 'Market template options',
    testId: 'market-options-card',
    fields: [
      {
        key: 'gridDensity',
        kind: 'select',
        ar: 'كثافة الشبكة',
        en: 'Grid density',
        choices: [
          { value: 'comfortable', ar: 'مريحة', en: 'Comfortable' },
          { value: 'compact', ar: 'مضغوطة', en: 'Compact' },
        ],
      },
      { key: 'showSidebar', kind: 'toggle', ar: 'إظهار الشريط الجانبي للتصنيفات', en: 'Show category sidebar' },
      { key: 'showDiscountBadge', kind: 'toggle', ar: 'إظهار شارة الخصم', en: 'Show discount badge' },
    ],
  },
  journal: {
    titleAr: 'خيارات قالب Journal',
    titleEn: 'Journal template options',
    testId: 'journal-options-card',
    fields: [
      {
        key: 'layoutStyle',
        kind: 'select',
        ar: 'شكل صفحة المنتجات',
        en: 'Listing layout',
        choices: [
          { value: 'editorial', ar: 'تحريري', en: 'Editorial' },
          { value: 'list', ar: 'قائمة', en: 'List' },
        ],
      },
      { key: 'showAuthorByline', kind: 'toggle', ar: 'إظهار توقيع الكاتب', en: 'Show author byline' },
      {
        key: 'featuredHero',
        kind: 'select',
        ar: 'اختيار المحرر الكبير',
        en: 'Large editor pick',
        choices: [
          { value: 'on', ar: 'مفعّل', en: 'On' },
          { value: 'off', ar: 'شبكة عادية', en: 'Plain grid' },
        ],
      },
    ],
  },
  boutique: {
    titleAr: 'خيارات قالب Boutique',
    titleEn: 'Boutique template options',
    testId: 'boutique-options-card',
    fields: [
      {
        key: 'heroStyle',
        kind: 'select',
        ar: 'شكل الواجهة',
        en: 'Hero style',
        choices: [
          { value: 'fullscreen', ar: 'ملء الشاشة', en: 'Full screen' },
          { value: 'split', ar: 'مقسّم', en: 'Split' },
        ],
      },
      {
        key: 'cardHover',
        kind: 'select',
        ar: 'تأثير بطاقة المنتج',
        en: 'Product card hover',
        choices: [
          { value: 'zoom', ar: 'تكبير الصورة', en: 'Zoom' },
          { value: 'second-image', ar: 'الصورة الثانية', en: 'Second image' },
        ],
      },
      { key: 'showQuickAdd', kind: 'toggle', ar: 'إظهار الإضافة السريعة', en: 'Show quick add' },
    ],
  },
  street: {
    titleAr: 'خيارات قالب Street',
    titleEn: 'Street template options',
    testId: 'street-options-card',
    fields: [
      { key: 'marquee', kind: 'toggle', ar: 'شريط الإعلان المتحرك', en: 'Scrolling announcement marquee' },
      {
        key: 'gridColumns',
        kind: 'select',
        ar: 'عدد أعمدة الشبكة',
        en: 'Grid columns',
        choices: [
          { value: '2', ar: 'عمودان', en: '2 columns' },
          { value: '3', ar: '3 أعمدة', en: '3 columns' },
          { value: '4', ar: '4 أعمدة', en: '4 columns' },
        ],
      },
      {
        key: 'badgeStyle',
        kind: 'select',
        ar: 'شكل الملصق',
        en: 'Badge style',
        choices: [
          { value: 'sticker', ar: 'ملصق مائل', en: 'Sticker' },
          { value: 'tag', ar: 'بطاقة', en: 'Tag' },
        ],
      },
    ],
  },
  minimal: {
    titleAr: 'خيارات قالب Minimal',
    titleEn: 'Minimal template options',
    testId: 'minimal-options-card',
    fields: [
      {
        key: 'gridColumns',
        kind: 'select',
        ar: 'عدد أعمدة الشبكة',
        en: 'Grid columns',
        choices: [
          { value: '2', ar: 'عمودان', en: '2 columns' },
          { value: '3', ar: '3 أعمدة', en: '3 columns' },
          { value: '4', ar: '4 أعمدة', en: '4 columns' },
        ],
      },
      { key: 'showSku', kind: 'toggle', ar: 'إظهار رمز المنتج في الشبكة', en: 'Show product SKU in grid' },
      {
        key: 'headerStyle',
        kind: 'select',
        ar: 'شكل الترويسة',
        en: 'Header style',
        choices: [
          { value: 'center', ar: 'متمركز', en: 'Centered' },
          { value: 'split', ar: 'مقسّم', en: 'Split' },
        ],
      },
    ],
  },
  food: {
    titleAr: 'خيارات قالب Food',
    titleEn: 'Food template options',
    testId: 'food-options-card',
    fields: [
      {
        key: 'menuLayout',
        kind: 'select',
        ar: 'شكل قائمة الطعام',
        en: 'Menu layout',
        choices: [
          { value: 'grid', ar: 'شبكة', en: 'Grid' },
          { value: 'list', ar: 'قائمة', en: 'List' },
        ],
      },
      { key: 'showCategoryTabs', kind: 'toggle', ar: 'إظهار تبويبات الأقسام', en: 'Show category tabs' },
      {
        key: 'priceStyle',
        kind: 'select',
        ar: 'شكل عرض السعر',
        en: 'Price style',
        choices: [
          { value: 'badge', ar: 'شارة', en: 'Badge' },
          { value: 'inline', ar: 'مضمّن', en: 'Inline' },
        ],
      },
    ],
  },
  souq: {
    titleAr: 'خيارات قالب Souq',
    titleEn: 'Souq template options',
    testId: 'souq-options-card',
    fields: [
      {
        key: 'gridColumns',
        kind: 'select',
        ar: 'عدد أعمدة الشبكة',
        en: 'Grid columns',
        choices: [
          { value: '2', ar: 'عمودان', en: '2 columns' },
          { value: '3', ar: '3 أعمدة', en: '3 columns' },
          { value: '4', ar: '4 أعمدة', en: '4 columns' },
        ],
      },
      { key: 'showFilters', kind: 'toggle', ar: 'إظهار شريط الفلاتر', en: 'Show filter rail' },
      {
        key: 'cardStyle',
        kind: 'select',
        ar: 'شكل بطاقة المنتج',
        en: 'Product card style',
        choices: [
          { value: 'bordered', ar: 'بإطار', en: 'Bordered' },
          { value: 'flat', ar: 'مسطّحة', en: 'Flat' },
        ],
      },
      { key: 'showDiscountBadge', kind: 'toggle', ar: 'إظهار شارة الخصم', en: 'Show discount badge' },
    ],
  },
  oasis: {
    titleAr: 'خيارات قالب Oasis',
    titleEn: 'Oasis template options',
    testId: 'oasis-options-card',
    fields: [
      {
        key: 'gridColumns',
        kind: 'select',
        ar: 'عدد أعمدة الشبكة',
        en: 'Grid columns',
        choices: [
          { value: '2', ar: 'عمودان', en: '2 columns' },
          { value: '3', ar: '3 أعمدة', en: '3 columns' },
          { value: '4', ar: '4 أعمدة', en: '4 columns' },
        ],
      },
      {
        key: 'gridStyle',
        kind: 'select',
        ar: 'شكل شبكة المنتجات',
        en: 'Product grid style',
        choices: [
          { value: 'table', ar: 'جدول بخطوط رفيعة', en: 'Hairline table' },
          { value: 'gallery', ar: 'بطاقات متباعدة', en: 'Spaced cards' },
        ],
      },
      {
        key: 'heroLayout',
        kind: 'select',
        ar: 'شكل الواجهة الرئيسية',
        en: 'Hero layout',
        choices: [
          { value: 'overlay', ar: 'صورة كاملة مع نص', en: 'Full image with text' },
          { value: 'split', ar: 'مقسّمة (نص وصورة)', en: 'Split (text and image)' },
        ],
      },
      { key: 'showFilters', kind: 'toggle', ar: 'إظهار شريط الفلاتر', en: 'Show filter rail' },
    ],
  },
  bazaar: {
    titleAr: 'خيارات قالب Bazaar',
    titleEn: 'Bazaar template options',
    testId: 'bazaar-options-card',
    fields: [
      {
        key: 'gridColumns',
        kind: 'select',
        ar: 'عدد أعمدة الشبكة',
        en: 'Grid columns',
        choices: [
          { value: '2', ar: 'عمودان', en: '2 columns' },
          { value: '3', ar: '3 أعمدة', en: '3 columns' },
          { value: '4', ar: '4 أعمدة', en: '4 columns' },
        ],
      },
      { key: 'showFilters', kind: 'toggle', ar: 'إظهار شريط الفلاتر', en: 'Show filter rail' },
      {
        key: 'cardStyle',
        kind: 'select',
        ar: 'شكل بطاقة المنتج',
        en: 'Product card style',
        choices: [
          { value: 'soft', ar: 'بظل ناعم', en: 'Soft shadow' },
          { value: 'outline', ar: 'بإطار', en: 'Outline' },
        ],
      },
      {
        key: 'headerTone',
        kind: 'select',
        ar: 'لون الترويسة',
        en: 'Header tone',
        choices: [
          { value: 'navy', ar: 'كحلي غامق', en: 'Dark navy' },
          { value: 'light', ar: 'فاتح', en: 'Light' },
        ],
      },
    ],
  },
  mono: {
    titleAr: 'خيارات قالب Mono',
    titleEn: 'Mono template options',
    testId: 'mono-options-card',
    fields: [
      {
        key: 'gridColumns',
        kind: 'select',
        ar: 'عدد أعمدة الشبكة',
        en: 'Grid columns',
        choices: [
          { value: '2', ar: 'عمودان', en: '2 columns' },
          { value: '3', ar: '3 أعمدة', en: '3 columns' },
          { value: '4', ar: '4 أعمدة', en: '4 columns' },
        ],
      },
      {
        key: 'imageRatio',
        kind: 'select',
        ar: 'نسبة صورة المنتج',
        en: 'Product image ratio',
        choices: [
          { value: 'square', ar: 'مربع 1:1', en: 'Square 1:1' },
          { value: '4:5', ar: 'طولي 4:5', en: 'Portrait 4:5' },
        ],
      },
      { key: 'showPromoBar', kind: 'toggle', ar: 'إظهار الشريط الترويجي', en: 'Show promo bar' },
    ],
  },
  bloom: {
    titleAr: 'خيارات قالب Bloom',
    titleEn: 'Bloom template options',
    testId: 'bloom-options-card',
    fields: [
      {
        key: 'gridColumns',
        kind: 'select',
        ar: 'عدد أعمدة الشبكة',
        en: 'Grid columns',
        choices: [
          { value: '2', ar: 'عمودان', en: '2 columns' },
          { value: '3', ar: '3 أعمدة', en: '3 columns' },
          { value: '4', ar: '4 أعمدة', en: '4 columns' },
        ],
      },
      {
        key: 'heroMode',
        kind: 'select',
        ar: 'شكل الواجهة الرئيسية',
        en: 'Hero mode',
        choices: [
          { value: 'float', ar: 'بطاقات عائمة', en: 'Floating cards' },
          { value: 'plain', ar: 'صورة بسيطة', en: 'Plain image' },
        ],
      },
      {
        key: 'cardRound',
        kind: 'select',
        ar: 'انحناء البطاقات',
        en: 'Card roundness',
        choices: [
          { value: 'soft', ar: 'ناعم', en: 'Soft' },
          { value: 'round', ar: 'دائري واسع', en: 'Extra round' },
        ],
      },
    ],
  },
  mall: {
    titleAr: 'خيارات قالب Mall',
    titleEn: 'Mall template options',
    testId: 'mall-options-card',
    fields: [
      {
        key: 'gridColumns',
        kind: 'select',
        ar: 'عدد أعمدة الشبكة',
        en: 'Grid columns',
        choices: [
          { value: '2', ar: 'عمودان', en: '2 columns' },
          { value: '3', ar: '3 أعمدة', en: '3 columns' },
          { value: '4', ar: '4 أعمدة', en: '4 columns' },
        ],
      },
      { key: 'showCategoryCircles', kind: 'toggle', ar: 'إظهار الأقسام الدائرية', en: 'Show circular categories' },
      {
        key: 'rowStyle',
        kind: 'select',
        ar: 'شكل صفوف المنتجات',
        en: 'Product row style',
        choices: [
          { value: 'carousel', ar: 'صفوف قابلة للتمرير', en: 'Scrollable rows' },
          { value: 'grid', ar: 'شبكة', en: 'Grid' },
        ],
      },
    ],
  },
};

export function ThemeOptionsCard({
  theme,
  value,
  disabled,
  arLabel,
  onChange,
}: {
  theme: string;
  value: Record<string, unknown>;
  disabled?: boolean;
  arLabel: (ar: string, en: string) => string;
  onChange: (next: Record<string, unknown>) => void;
}) {
  const def = CARDS[theme as OptionsTheme];
  if (!def) return null;
  return (
    <Card data-testid={def.testId}>
      <CardHeader>
        <CardTitle>{arLabel(def.titleAr, def.titleEn)}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {def.fields.map((f) =>
          f.kind === 'select' ? (
            <Field key={f.key} label={arLabel(f.ar, f.en)}>
              <Select
                aria-label={arLabel(f.ar, f.en)}
                value={String(value[f.key] ?? '')}
                disabled={disabled}
                onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}
              >
                {(f.choices ?? []).map((c) => (
                  <option key={c.value} value={c.value}>
                    {arLabel(c.ar, c.en)}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <label key={f.key} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm">
              <span>{arLabel(f.ar, f.en)}</span>
              <input
                type="checkbox"
                checked={Boolean(value[f.key])}
                disabled={disabled}
                onChange={(e) => onChange({ ...value, [f.key]: e.target.checked })}
              />
            </label>
          ),
        )}
      </CardContent>
    </Card>
  );
}
