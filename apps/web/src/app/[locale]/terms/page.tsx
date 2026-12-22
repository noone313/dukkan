import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/format';

export const metadata: Metadata = {
  title: 'الشروط والأحكام',
  description: 'الشروط والأحكام',
};

export function generateStaticParams() {
  return [{ locale: 'ar' }, { locale: 'en' }];
}

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ar = locale === 'ar';
  return (
    <main className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">
        {ar ? 'الشروط والأحكام' : 'Terms and Conditions'}
      </h1>
      <p className="mt-6 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
        {ar
          ? 'هذه الصفحة قيد الإعداد. سيُضاف نص الشروط والأحكام الرسمي هنا.'
          : 'This page is under construction. The official terms and conditions text will be added here.'}
      </p>
    </main>
  );
}
