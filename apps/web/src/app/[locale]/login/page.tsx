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

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
type Form = z.infer<typeof schema>;

export default function LoginPage() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (values) => {
    setServerError('');
    try {
      const { user } = await clientFetch<{ user: SessionUser }>('/auth/login', { method: 'POST', body: values });
      router.push(`/${locale}/${user.isSuperAdmin ? 'admin' : 'dashboard'}`);
      router.refresh();
    } catch (err) {
      setServerError(errorMessage((err as Error).message, t));
    }
  });

  return (
    <AuthShell
      locale={locale}
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      footer={
        <span>
          {t('auth.noAccount')}{' '}
          <Link href={`/${locale}/register`} className="font-medium text-primary hover:underline">
            {t('auth.register')}
          </Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label={t('common.email')} error={errors.email && t('errors.generic')}>
          <Input type="email" autoComplete="email" dir="ltr" {...register('email')} />
        </Field>
        <Field label={t('auth.password')} error={errors.password && t('errors.generic')}>
          <Input type="password" autoComplete="current-password" dir="ltr" {...register('password')} />
        </Field>
        {serverError && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{serverError}</p>}
        <div className="flex items-center justify-between text-sm">
          <Link href={`/${locale}/forgot-password`} className="text-muted-foreground hover:text-primary">
            {t('auth.forgot')}
          </Link>
        </div>
        <Button type="submit" className="w-full" loading={isSubmitting}>
          {t('auth.login')}
        </Button>
      </form>
    </AuthShell>
  );
}
