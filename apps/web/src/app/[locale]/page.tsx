import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Store } from 'lucide-react';
import { isLocale } from '@/lib/format';

const DEMOS = [
  { slug: 'aura', nameAr: 'أورا · عطور', nameEn: 'Aura · Perfumes', noteAr: 'ثيم Atelier — بوتيك تحريري', noteEn: 'Atelier — editorial boutique' },
  { slug: 'sahara', nameAr: 'صحارى · المنزل', nameEn: 'Sahara · Home', noteAr: 'ثيم Linen — حياة طبيعية', noteEn: 'Linen — soft natural lifestyle' },
  { slug: 'maison', nameAr: 'ميزون نوار · جلود', nameEn: 'Maison Noir · Leather', noteAr: 'ثيم Obsidian — فخامة داكنة', noteEn: 'Obsidian — dark luxury' },
  { slug: 'noor', nameAr: 'نور · كتب', nameEn: 'Noor · Books', noteAr: 'ثيم Meridian — بانتظار الموافقة', noteEn: 'Meridian — pending approval' },
];

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ar = locale === 'ar';
  const Arrow = ar ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <div className="flex items-center gap-2 font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-teal-700 text-white">
            <Store className="size-4" />
          </span>
          دكان · Dukkan
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <Link href={`/${locale}/login`} className="text-slate-600 hover:text-slate-900">
            {ar ? 'تسجيل الدخول' : 'Sign in'}
          </Link>
          <Link
            href={`/${locale}/register`}
            className="rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800"
          >
            {ar ? 'أنشئ متجرك' : 'Create your store'}
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4">
        <section className="py-16 text-center sm:py-24">
          <h1 className="mx-auto max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            {ar ? 'منصّة متاجر إلكترونية عربية، بسيطة وقوية' : 'A bilingual e-commerce platform, simple and powerful'}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-slate-600">
            {ar
              ? 'أنشئ متجرك خلال دقائق: منتجات ثنائية اللغة، قوالب قابلة للتخصيص، دفع عند الاستلام أو بالبطاقة، ولوحة تحكم كاملة.'
              : 'Launch in minutes: bilingual products, customizable themes, COD or card payments, and a full merchant dashboard.'}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/${locale}/register`}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-6 py-3 font-medium text-white hover:bg-teal-800"
            >
              {ar ? 'ابدأ الآن مجاناً' : 'Start free'}
              <Arrow className="size-4" />
            </Link>
            <Link
              href={`/${locale}/login`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-6 py-3 font-medium text-slate-700 hover:bg-white"
            >
              {ar ? 'لوحة التاجر' : 'Merchant dashboard'}
            </Link>
          </div>
        </section>

        <section className="pb-20">
          <h2 className="mb-6 text-center text-lg font-semibold text-slate-900">
            {ar ? 'متاجر تجريبية جاهزة' : 'Demo stores'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEMOS.map((demo) => (
              <Link
                key={demo.slug}
                href={`/${locale}/s/${demo.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-teal-600 hover:shadow-sm"
              >
                <p className="font-semibold text-slate-900">{ar ? demo.nameAr : demo.nameEn}</p>
                <p className="mt-1 text-sm text-slate-500">{ar ? demo.noteAr : demo.noteEn}</p>
                <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700">
                  {ar ? 'زيارة المتجر' : 'Visit store'}
                  <Arrow className="size-4 transition group-hover:translate-x-0.5" />
                </p>
              </Link>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-slate-400" dir="ltr">
            aura.localhost:3000 · sahara.localhost:3000
          </p>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        {ar ? 'دكان — منصّة متاجر متعددة المستأجرين' : 'Dukkan — multi-tenant commerce platform'}
      </footer>
    </div>
  );
}
