import { notFound, redirect } from 'next/navigation';
import { DashShell } from '@/components/dash/shell';
import { getSession } from '@/lib/api';
import { isLocale } from '@/lib/format';

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await getSession();
  if (!user) redirect(`/${locale}/login`);
  if (!user.stores.length) {
    if (user.isSuperAdmin) redirect(`/${locale}/admin`);
    redirect(`/${locale}/register`);
  }
  return (
    <DashShell locale={locale} user={user}>
      {children}
    </DashShell>
  );
}
