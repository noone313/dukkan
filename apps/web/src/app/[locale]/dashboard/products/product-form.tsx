'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { useFieldArray, useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Select, Switch, Textarea, useToast } from '@dukkan/ui';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { clientFetch } from '@/lib/api-client';
import { useI18n } from '@/components/i18n-provider';
import { errorMessage } from '@/lib/errors';
import type { CategoryRow, ProductDetail, VariantRow } from '@/lib/types';

type Locale = 'ar' | 'en';

const numberish = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
  z.number({ invalid_type_error: 'number' }).min(0),
);
const optionalNumberish = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().min(0).nullable(),
);

const schema = z.object({
  nameAr: z.string().min(1),
  nameEn: z.string().min(1),
  descriptionAr: z.string().optional(),
  descriptionEn: z.string().optional(),
  sku: z.string().optional(),
  price: numberish,
  salePrice: optionalNumberish,
  stock: z.preprocess((v) => (v === '' ? undefined : Number(v)), z.number().int().min(0)),
  status: z.enum(['draft', 'active', 'archived']),
  isFeatured: z.boolean(),
  categoryId: z.string().optional(),
  seoTitleAr: z.string().optional(),
  seoTitleEn: z.string().optional(),
  seoDescriptionAr: z.string().optional(),
  seoDescriptionEn: z.string().optional(),
  variants: z.array(
    z.object({
      nameAr: z.string().min(1),
      nameEn: z.string().min(1),
      sku: z.string().optional(),
      price: optionalNumberish,
      stock: z.preprocess((v) => (v === '' ? 0 : Number(v)), z.number().int().min(0)),
    }),
  ),
});
type Form = z.infer<typeof schema>;

export function ProductForm({
  locale,
  storeId,
  storeSlug,
  categories,
  initial,
}: {
  locale: Locale;
  storeId: string;
  storeSlug: string;
  categories: CategoryRow[];
  initial: { product: ProductDetail; variants: VariantRow[] } | null;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const { toast } = useToast();
  const [images, setImages] = useState<string[]>(initial?.product.images ?? []);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema) as Resolver<Form>,
    defaultValues: initial
      ? {
          nameAr: initial.product.nameAr,
          nameEn: initial.product.nameEn,
          descriptionAr: initial.product.descriptionAr ?? '',
          descriptionEn: initial.product.descriptionEn ?? '',
          sku: initial.product.sku,
          price: Number(initial.product.price),
          salePrice: initial.product.salePrice ? Number(initial.product.salePrice) : null,
          stock: initial.product.stock,
          status: initial.product.status,
          isFeatured: initial.product.isFeatured,
          categoryId: initial.product.categoryId ?? '',
          seoTitleAr: initial.product.seoTitleAr ?? '',
          seoTitleEn: initial.product.seoTitleEn ?? '',
          seoDescriptionAr: initial.product.seoDescriptionAr ?? '',
          seoDescriptionEn: initial.product.seoDescriptionEn ?? '',
          variants: initial.variants.map((v) => ({
            nameAr: v.nameAr,
            nameEn: v.nameEn,
            sku: v.sku ?? '',
            price: v.price ? Number(v.price) : null,
            stock: v.stock,
          })),
        }
      : {
          nameAr: '',
          nameEn: '',
          descriptionAr: '',
          descriptionEn: '',
          sku: '',
          price: undefined as unknown as number,
          salePrice: null,
          stock: 0,
          status: 'active',
          isFeatured: false,
          categoryId: '',
          seoTitleAr: '',
          seoTitleEn: '',
          seoDescriptionAr: '',
          seoDescriptionEn: '',
          variants: [],
        },
  });

  const variantsArray = useFieldArray({ control, name: 'variants' });
  const isFeatured = watch('isFeatured');
  const status = watch('status');

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const data = new FormData();
        data.append('file', file);
        const res = await fetch('/api/merchant/uploads', { method: 'POST', headers: { 'x-store-id': storeId }, body: data });
        if (!res.ok) throw new Error('UPLOAD_FAILED');
        const json = (await res.json()) as { media: { url: string } };
        setImages((prev) => [...prev, json.media.url].slice(0, 8));
      }
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    const payload = {
      nameAr: values.nameAr.trim(),
      nameEn: values.nameEn.trim(),
      descriptionAr: values.descriptionAr ?? '',
      descriptionEn: values.descriptionEn ?? '',
      sku: values.sku ?? '',
      price: values.price,
      salePrice: values.salePrice,
      stock: values.stock,
      status: values.status,
      isFeatured: values.isFeatured,
      categoryId: values.categoryId || null,
      images,
      seoTitleAr: values.seoTitleAr || undefined,
      seoTitleEn: values.seoTitleEn || undefined,
      seoDescriptionAr: values.seoDescriptionAr || undefined,
      seoDescriptionEn: values.seoDescriptionEn || undefined,
      variants: values.variants.map((v) => ({
        nameAr: v.nameAr.trim(),
        nameEn: v.nameEn.trim(),
        sku: v.sku?.trim() || undefined,
        price: v.price,
        stock: v.stock,
      })),
    };
    try {
      if (initial) {
        await clientFetch(`/merchant/products/${initial.product.id}`, { method: 'PATCH', storeId, body: payload });
      } else {
        await clientFetch('/merchant/products', { method: 'POST', storeId, body: payload });
      }
      toast(t('common.saved'));
      router.push(`/${locale}/dashboard/products?store=${storeSlug}`);
      router.refresh();
    } catch (err) {
      toast(errorMessage((err as Error).message, t), 'error');
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {initial ? t('common.edit') : t('dash.addProduct')}
          </h1>
          {initial && (
            <Link href={`/${locale}/s/${storeSlug}/p/${initial.product.slug}`} target="_blank" className="text-xs text-primary hover:underline">
              {t('dash.viewOnStore')}
            </Link>
          )}
        </div>
        <div className="flex gap-2">
          <Link href={`/${locale}/dashboard/products?store=${storeSlug}`}>
            <Button type="button" variant="outline">
              {t('common.cancel')}
            </Button>
          </Link>
          <Button type="submit" loading={isSubmitting}>
            {t('common.save')}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>{t('dash.basicInfo')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('dash.nameAr')} error={errors.nameAr && t('errors.generic')}>
                  <Input dir="rtl" {...register('nameAr')} />
                </Field>
                <Field label={t('dash.nameEn')} error={errors.nameEn && t('errors.generic')}>
                  <Input dir="ltr" {...register('nameEn')} />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('dash.descriptionAr')}>
                  <Textarea dir="rtl" rows={5} {...register('descriptionAr')} />
                </Field>
                <Field label={t('dash.descriptionEn')}>
                  <Textarea dir="ltr" rows={5} {...register('descriptionEn')} />
                </Field>
              </div>
              <Field label={t('dash.sku')}>
                <Input dir="ltr" {...register('sku')} />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.images')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {images.map((url, i) => (
                  <div key={`${url}-${i}`} className="group relative size-20 overflow-hidden rounded-lg border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="size-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute end-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                      aria-label={t('common.delete')}
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  disabled={uploading || images.length >= 8}
                  onClick={() => fileRef.current?.click()}
                  className="flex size-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:bg-secondary/40 disabled:opacity-50"
                >
                  <ImagePlus className="size-5" />
                  {uploading ? t('common.loading') : t('common.upload')}
                </button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{t('dash.imageUploadHint')}</p>
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.variants')}</CardTitle>
              <Button type="button" size="sm" variant="outline" onClick={() => variantsArray.append({ nameAr: '', nameEn: '', sku: '', price: null, stock: 0 })}>
                <Plus className="size-3.5" /> {t('dash.addVariant')}
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {variantsArray.fields.length === 0 && (
                <p className="py-2 text-center text-xs text-muted-foreground">—</p>
              )}
              {variantsArray.fields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-2 gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1fr_1fr_0.7fr_0.6fr_0.6fr_auto]">
                  <Input placeholder={t('dash.variantNameAr')} dir="rtl" {...register(`variants.${index}.nameAr`)} />
                  <Input placeholder={t('dash.variantNameEn')} dir="ltr" {...register(`variants.${index}.nameEn`)} />
                  <Input placeholder={t('dash.sku')} dir="ltr" {...register(`variants.${index}.sku`)} />
                  <Input placeholder={t('common.price')} type="number" step="0.01" dir="ltr" {...register(`variants.${index}.price`)} />
                  <Input placeholder={t('dash.stock')} type="number" dir="ltr" {...register(`variants.${index}.stock`)} />
                  <Button type="button" variant="ghost" size="icon" onClick={() => variantsArray.remove(index)} aria-label={t('common.delete')}>
                    <Trash2 className="size-3.5 text-danger" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('dash.seo')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('dash.seoTitleAr')}>
                  <Input dir="rtl" {...register('seoTitleAr')} />
                </Field>
                <Field label={t('dash.seoTitleEn')}>
                  <Input dir="ltr" {...register('seoTitleEn')} />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="SEO description (ar)">
                  <Textarea dir="rtl" rows={2} {...register('seoDescriptionAr')} />
                </Field>
                <Field label="SEO description (en)">
                  <Textarea dir="ltr" rows={2} {...register('seoDescriptionEn')} />
                </Field>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t('dash.pricing')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label={t('common.price')} error={errors.price && t('errors.generic')}>
                <Input type="number" step="0.01" min={0} dir="ltr" {...register('price')} />
              </Field>
              <Field label={t('dash.salePrice')}>
                <Input type="number" step="0.01" min={0} dir="ltr" {...register('salePrice')} />
              </Field>
              <Field label={t('dash.stock')} error={errors.stock && t('errors.generic')}>
                <Input type="number" min={0} dir="ltr" {...register('stock')} />
              </Field>
              <Field label={t('common.status')}>
                <Select
                  value={status}
                  onChange={(e) => setValue('status', e.target.value as Form['status'])}
                >
                  <option value="active">{t('status.active')}</option>
                  <option value="draft">{t('status.draft')}</option>
                  <option value="archived">{t('status.archived')}</option>
                </Select>
              </Field>
              <Field label={t('dash.category')}>
                <Select {...register('categoryId')}>
                  <option value="">—</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {locale === 'ar' ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </Select>
              </Field>
              <label className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-sm">
                <span>{t('dash.featured')}</span>
                <Switch checked={isFeatured} onChange={(v) => setValue('isFeatured', v)} />
              </label>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
