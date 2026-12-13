import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin/shell';
import { requireAdmin } from '@/lib/dash';
import { isLocale, localeDir } from '@/lib/format';

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const user = await requireAdmin(locale);
  return (
    <div dir={localeDir(locale)}>
      <AdminShell locale={locale} user={user}>
        {children}
      </AdminShell>
    </div>
  );
}
