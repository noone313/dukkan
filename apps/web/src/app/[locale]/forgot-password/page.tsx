'use client';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Button, Field, Input } from '@dukkan/ui';
import { AuthShell } from '@/components/auth-shell';
import { useI18n } from '@/components/i18n-provider';
import { clientFetch } from '@/lib/api-client';
import { errorMessage } from '@/lib/errors';

const schema = z.object({ email: z.string().email() });
type Form = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const { locale, t } = useI18n();
  const [sent, setSent] = useState<string | null>(null);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async ({ email }) => {
    setServerError('');
    try {
      await clientFetch('/auth/forgot-password', { method: 'POST', body: { email } });
      setSent(email);
    } catch (err) {
      setServerError(errorMessage((err as Error).message, t));
    }
  });

  return (
    <AuthShell
      locale={locale}
      title={sent ? t('auth.sentTitle') : t('auth.forgotTitle')}
      subtitle={sent ? t('auth.sentBody', { email: sent }) : t('auth.forgotSubtitle')}
      footer={
        <Link href={`/${locale}/login`} className="font-medium text-primary hover:underline">
          {t('auth.login')}
        </Link>
      }
    >
      {!sent && (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label={t('common.email')} error={errors.email && t('errors.generic')}>
            <Input type="email" autoComplete="email" dir="ltr" {...register('email')} />
          </Field>
          {serverError && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{serverError}</p>}
          <Button type="submit" className="w-full" loading={isSubmitting}>
            {t('auth.forgotSend')}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
