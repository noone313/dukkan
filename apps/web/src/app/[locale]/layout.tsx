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
import { headers } from 'next/headers';
import { Providers } from '@/components/providers';
import '../globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap', preload: false });
const cairo = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-cairo', display: 'swap', preload: false });
const tajawal = Tajawal({ subsets: ['arabic'], weight: ['400', '500', '700', '800'], variable: '--font-tajawal', display: 'swap', preload: false });
const plex = IBM_Plex_Sans_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600', '700'], variable: '--font-plex', display: 'swap', preload: false });
const space = Space_Grotesk({ subsets: ['latin'], variable: '--font-space', display: 'swap', preload: false });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap', preload: false });
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-cormorant', display: 'swap', preload: false });
const notoNaskh = Noto_Naskh_Arabic({ subsets: ['arabic'], weight: ['400', '500', '600', '700'], variable: '--font-noto-naskh', display: 'swap', preload: false });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap', preload: false });
const amiri = Amiri({ subsets: ['arabic'], weight: ['400', '700'], variable: '--font-amiri', display: 'swap', preload: false });
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito', display: 'swap', preload: false });
const alexandria = Alexandria({ subsets: ['arabic'], variable: '--font-alexandria', display: 'swap', preload: false });
const readex = Readex_Pro({ subsets: ['arabic'], variable: '--font-readex', display: 'swap', preload: false });
const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans', display: 'swap', preload: false });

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
  const pathname = (await headers()).get('x-pathname') ?? '';
  const isStorefront = /\/s\/[\w-]+/.test(pathname);
  const appSans = isStorefront ? 'ui-sans-serif, system-ui, sans-serif' : 'var(--font-inter)';
  const appAr = isStorefront ? 'ui-sans-serif, system-ui, sans-serif' : 'var(--font-cairo)';
  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <body
        className={`${fontVars} min-h-screen antialiased`}
        style={{ '--font-app-sans': appSans, '--font-ar': appAr } as React.CSSProperties}
      >
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
