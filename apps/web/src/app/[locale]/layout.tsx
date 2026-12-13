import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IBM_Plex_Sans_Arabic, Cairo, Tajawal, Inter, Space_Grotesk, Playfair_Display } from 'next/font/google';
import { isLocale } from '@/lib/format';
import { Providers } from '@/components/providers';
import '../globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const cairo = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-cairo', display: 'swap' });
const tajawal = Tajawal({ subsets: ['arabic'], weight: ['400', '500', '700', '800'], variable: '--font-tajawal', display: 'swap' });
const plex = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600', '700'], variable: '--font-plex', display: 'swap' });
const space = Space_Grotesk({ subsets: ['latin'], variable: '--font-space', display: 'swap' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'دكان · Dukkan', template: '%s · دكان' },
  description: 'منصة متاجر إلكترونية متعددة المستأجرين — أنشئ متجرك في دقيقة',
};

export function generateStaticParams() {
  return [{ locale: 'ar' }, { locale: 'en' }];
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <body
        className={`${inter.variable} ${cairo.variable} ${tajawal.variable} ${plex.variable} ${space.variable} ${playfair.variable} min-h-screen antialiased [--font-app-sans:var(--font-inter)] [--font-ar:var(--font-cairo)]`}
        style={{ '--font-app-sans': 'var(--font-inter)', '--font-ar': 'var(--font-cairo)' } as React.CSSProperties}
      >
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
