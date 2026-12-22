import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/format';

export const metadata: Metadata = {
  title: 'الخصوصية',
  description: 'سياسة الخصوصية',
};

export function generateStaticParams() {
  return [{ locale: 'ar' }, { locale: 'en' }];
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ar = locale === 'ar';
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">
        {ar ? 'سياسة الخصوصية' : 'Privacy Policy'}
      </h1>
      <p className="mt-6 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
        {ar
          ? 'هذه الصفحة قيد الإعداد. سيُضاف نص سياسة الخصوصية الرسمية هنا.'
          : 'This page is under construction. The official privacy policy text will be added here.'}
      </p>
    </main>
  );
}
