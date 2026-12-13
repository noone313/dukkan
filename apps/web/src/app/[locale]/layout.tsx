import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Amiri,
  Alexandria,
  Cairo,
  Cormorant_Garamond,
  DM_Sans,
  IBM_Plex_Sans_Arabic,
  Inter,
  Manrope,
  Noto_Naskh_Arabic,
  Nunito,
  Playfair_Display,
  Readex_Pro,
  Space_Grotesk,
  Tajawal,
} from 'next/font/google';
import { isLocale } from '@/lib/format';
import { Providers } from '@/components/providers';
import '../globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const cairo = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-cairo', display: 'swap' });
const tajawal = Tajawal({ subsets: ['arabic'], weight: ['400', '500', '700', '800'], variable: '--font-tajawal', display: 'swap' });
const plex = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600', '700'], variable: '--font-plex', display: 'swap' });
const space = Space_Grotesk({ subsets: ['latin'], variable: '--font-space', display: 'swap' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap' });
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-cormorant', display: 'swap' });
const notoNaskh = Noto_Naskh_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600', '700'], variable: '--font-noto-naskh', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
const amiri = Amiri({ subsets: ['arabic'], weight: ['400', '700'], variable: '--font-amiri', display: 'swap' });
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito', display: 'swap' });
const alexandria = Alexandria({ subsets: ['arabic'], variable: '--font-alexandria', display: 'swap' });
const readex = Readex_Pro({ subsets: ['arabic'], variable: '--font-readex', display: 'swap' });
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans', display: 'swap' });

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
  const fontVars = [
    inter.variable,
    cairo.variable,
    tajawal.variable,
    plex.variable,
    space.variable,
    playfair.variable,
    cormorant.variable,
    notoNaskh.variable,
    manrope.variable,
    amiri.variable,
    nunito.variable,
    alexandria.variable,
    readex.variable,
    dmSans.variable,
  ].join(' ');
  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <body
        className={`${fontVars} min-h-screen antialiased [--font-app-sans:var(--font-inter)] [--font-ar:var(--font-cairo)]`}
        style={{ '--font-app-sans': 'var(--font-inter)', '--font-ar': 'var(--font-cairo)' } as React.CSSProperties}
      >
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
