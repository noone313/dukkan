import { ResetForm } from './reset-form';

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = await params;
  const { token } = await searchParams;
  return <ResetForm locale={locale === 'en' ? 'en' : 'ar'} token={token ?? ''} />;
}
