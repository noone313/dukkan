'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import type { Locale } from '@dukkan/i18n';
import { Button, Field, Input } from '@dukkan/ui';
import { AuthShell } from '@/components/auth-shell';
import { useI18n } from '@/components/i18n-provider';
import { clientFetch } from '@/lib/api-client';
import { errorMessage } from '@/lib/errors';

const schema = z
  .object({ password: z.string().min(8).max(100), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'] });
type Form = z.infer<typeof schema>;

export function ResetForm({ locale, token }: { locale: Locale; token: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async ({ password }) => {
    setServerError('');
    try {
      await clientFetch('/auth/reset-password', { method: 'POST', body: { token, password } });
      setDone(true);
      setTimeout(() => router.push(`/${locale}/login`), 1600);
    } catch (err) {
      setServerError(errorMessage((err as Error).message, t));
    }
  });

  return (
    <AuthShell
      locale={locale}
      title={t('auth.resetTitle')}
      subtitle={done ? t('auth.resetDone') : t('auth.resetSubtitle')}
      footer={
        <Link href={`/${locale}/login`} className="font-medium text-primary hover:underline">
          {t('auth.login')}
        </Link>
      }
    >
      {!token ? (
        <p className="text-sm text-danger">{t('errors.generic')}</p>
      ) : done ? null : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label={t('auth.password')} error={errors.password && t('errors.weakPassword')}>
            <Input type="password" autoComplete="new-password" dir="ltr" {...register('password')} />
          </Field>
          <Field label={t('auth.confirmPassword')} error={errors.confirm && t('errors.passwordMismatch')}>
            <Input type="password" autoComplete="new-password" dir="ltr" {...register('confirm')} />
          </Field>
          {serverError && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{serverError}</p>}
          <Button type="submit" className="w-full" loading={isSubmitting}>
            {t('common.save')}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
