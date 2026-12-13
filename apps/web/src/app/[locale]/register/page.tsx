'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Button, Field, Input } from '@dukkan/ui';
import { AuthShell } from '@/components/auth-shell';
import { useI18n } from '@/components/i18n-provider';
import { clientFetch, type SessionUser } from '@/lib/api-client';
import { errorMessage } from '@/lib/errors';

const slugPattern = /^[a-z0-9](?:[a-z0-9-]{0,36}[a-z0-9])?$/;

const schema = z
  .object({
    name: z.string().min(2).max(80),
    email: z.string().email(),
    password: z.string().min(8).max(100),
    confirm: z.string(),
    storeName: z.string().min(2).max(80),
    storeSlug: z.string().min(3).max(40).regex(slugPattern),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'mismatch' });
type Form = z.infer<typeof schema>;

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export default function RegisterPage() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (values) => {
    setServerError('');
    try {
      await clientFetch<{ user: SessionUser }>('/auth/register', {
        method: 'POST',
        body: {
          name: values.name,
          email: values.email,
          password: values.password,
          storeName: values.storeName,
          storeSlug: values.storeSlug,
        },
      });
      router.push(`/${locale}/dashboard`);
      router.refresh();
    } catch (err) {
      setServerError(errorMessage((err as Error).message, t));
    }
  });

  return (
    <AuthShell
      locale={locale}
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      footer={
        <span>
          {t('auth.haveAccount')}{' '}
          <Link href={`/${locale}/login`} className="font-medium text-primary hover:underline">
            {t('auth.login')}
          </Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('auth.fullName')} error={errors.name && t('errors.generic')}>
            <Input autoComplete="name" {...register('name')} />
          </Field>
          <Field label={t('common.email')} error={errors.email && t('errors.generic')}>
            <Input type="email" autoComplete="email" dir="ltr" {...register('email')} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('auth.password')} error={errors.password && t('errors.weakPassword')}>
            <Input type="password" autoComplete="new-password" dir="ltr" {...register('password')} />
          </Field>
          <Field label={t('auth.confirmPassword')} error={errors.confirm && t('errors.passwordMismatch')}>
            <Input type="password" autoComplete="new-password" dir="ltr" {...register('confirm')} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('auth.storeName')} error={errors.storeName && t('errors.generic')}>
            <Input
              {...register('storeName', {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  const slug = getValues('storeSlug');
                  if (!slug || slug === slugify(getValues('storeName'))) {
                    setValue('storeSlug', slugify(e.target.value), { shouldValidate: false });
                  }
                },
              })}
            />
          </Field>
          <Field label={t('auth.storeSlug')} hint={t('auth.storeSlugHint')} error={errors.storeSlug && t('auth.storeSlugHint')}>
            <Input dir="ltr" {...register('storeSlug')} />
          </Field>
        </div>
        {serverError && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{serverError}</p>}
        <Button type="submit" className="w-full" loading={isSubmitting}>
          {t('auth.register')}
        </Button>
        <p className="text-center text-xs text-muted-foreground">{t('auth.pendingNote')}</p>
      </form>
    </AuthShell>
  );
}
