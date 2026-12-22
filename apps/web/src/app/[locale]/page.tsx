import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { isLocale } from '@/lib/format';
import { brand, PLATFORM_YEAR } from '@/lib/brand';
import {
  brandHasDemoStore,
  brandDemoStoreUrl,
  brandHasContact,
  brandWhatsAppLink,
  brandMailto,
} from '@/lib/brand';
import { LANDING_AR } from '@/content/landing.ar';
import { LANDING_EN } from '@/content/landing.en';
import { Navbar } from '@/components/landing/Navbar';
import { ThemeGallery } from '@/components/landing/ThemeGallery';
import { FAQ } from '@/components/landing/FAQ';

type Content = typeof LANDING_AR | typeof LANDING_EN;

const WEB_URL = (process.env.WEB_URL ?? 'http://localhost:3000').replace(/\/$/, '');

const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'Dukkan',
      url: `${WEB_URL}/ar`,
      description:
        'An e-commerce platform for Iraqi merchants: bilingual products, customizable themes, cash on delivery, and a full dashboard.',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Dukkan',
      applicationCategory: 'BusinessApplication',
      description:
        'Create and run online stores with bilingual products, 14+ themes, WhatsApp messaging, order tracking, abandoned-cart recovery, and COD settlement reconciliation.',
      operatingSystem: 'Web',
      url: `${WEB_URL}/ar`,
    },
    {
      '@type': 'WebSite',
      name: 'Dukkan',
      url: `${WEB_URL}/ar`,
    },
  ],
};

const JSON_LD_SAFE = JSON.stringify(JSON_LD).replace(/</g, '\\u003c');

export const metadata: Metadata = {
  title: { default: 'دكان · Dukkan', template: '%s · دكان' },
  description:
    'Dukkan — منصة متاجر إلكترونية للتجار في العراق. أنشئ متجرك في دقائق، اختر قالباً من 14+ تصميم، فعّل الدفع عند الاستلام، وإدارة كاملة من لوحة تحكم عربية.',
  openGraph: {
    title: 'دكان · منصّة متجرك الإلكتروني',
    description: 'أنشئ متجرك الإلكتروني في دقائق مع الدفع عند الاستلام ولوحة تحكم كاملة.',
    type: 'website',
    url: `${WEB_URL}/ar`,
    images: [{ url: '/marketing/og-1200x630.png', width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image', images: ['/marketing/og-1200x630.png'] },
  alternates: {
    canonical: `${WEB_URL}/ar`,
    languages: { ar: `${WEB_URL}/ar`, en: `${WEB_URL}/en` },
  },
};

export function generateStaticParams() {
  return [{ locale: 'ar' }, { locale: 'en' }];
}

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ar = locale === 'ar';
  const c: Content = ar ? LANDING_AR : LANDING_EN;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON_LD_SAFE }}
      />
      <Navbar locale={locale} />
      <main>
        <Hero c={c} ar={ar} locale={locale} />
        <TrustBar c={c} />
        <ProblemSolution c={c} ar={ar} />
        <Features c={c} ar={ar} locale={locale} />
        <ThemeGallery ar={ar} c={c} />
        <Dashboard c={c} ar={ar} locale={locale} />
        <HowItWorks c={c} ar={ar} />
        <ForIraq c={c} ar={ar} />
        <FAQ ar={ar} c={c} />
        <CTA c={c} ar={ar} locale={locale} />
        <Footer c={c} ar={ar} locale={locale} />
      </main>
    </>
  );
}

/* ---------- Hero ---------- */
function Hero({ c, ar, locale }: { c: Content; ar: boolean; locale: string }) {
  const demo = brandHasDemoStore();
  return (
    <section className="relative pt-16 pb-24 sm:pt-24 sm:pb-32 overflow-hidden" aria-labelledby="hero-heading">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center relative">
          <div className="lg:pr-10 rtl:lg:pl-10 relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
              {ar ? 'ابدأ مجاناً · لا يتطلب بطاقة' : 'Start free · No card required'}
            </span>
            <h1 id="hero-heading" className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-tight text-foreground">
              {c.hero.headline}
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-muted-foreground leading-relaxed max-w-lg">
              {c.hero.subhead}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href={`/${locale}/register`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-8 py-4 font-semibold text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90 transition"
                aria-label={c.hero.primary}
              >
                {c.hero.primary}
                <ArrowRight className="size-5" />
              </Link>
              {demo && (
                <Link
                  href={brandDemoStoreUrl(locale) ?? '/'}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-8 py-4 font-semibold text-foreground shadow-sm hover:bg-secondary transition"
                  aria-label={c.hero.secondary}
                >
                  {c.hero.secondary}
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-6 relative z-10">
            {/* Browser frame (desktop store) */}
            <div className="hero-frame w-full aspect-[16/9] lg:aspect-[3/2] bg-card rounded-2xl border border-border p-4 lg:p-6 shadow-xl">
              <Image
                src="/marketing/store-aura-meridian-desktop.png"
                alt={ar ? 'متجر أورا على ثيم Meridian — ديسكتوب' : 'Aura store on Meridian theme — desktop'}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                priority
                className="rounded-xl object-cover"
              />
            </div>
            {/* Mobile frame overlapping */}
            <div className="mt-6 lg:mt-0 lg:-mt-16 lg:ml-12 rtl:lg:ml-0 rtl:lg:mr-12 relative z-20">
              <div className="phone w-full max-w-md mx-auto aspect-[9/16] bg-[#0f172a] overflow-hidden">
                <Image
                  src="/marketing/store-aura-meridian-mobile.png"
                  alt={ar ? 'متجر أورا على الجوال' : 'Aura store on mobile'}
                  fill
                  sizes="(max-width: 768px) 85vw, 340w"
                  className="object-cover"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Trust bar ---------- */
function TrustBar({ c }: { c: Content }) {
  return (
    <section className="border-y border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="text-center text-base font-semibold text-muted-foreground tracking-wide uppercase">{c.trust.title}</h2>
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8">
          {c.trust.items.map((item, i) => (
            <div key={i} className="flex flex-col items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                {TRUST_ICONS[i]}
              </div>
              <div className="text-center">
                <h3 className="text-sm font-semibold text-foreground">{item.label}</h3>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const TRUST_ICONS = [
  <svg key="a" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>,
  <svg key="b" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>,
  <svg key="c" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  <svg key="d" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
  <svg key="e" className="size-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" /></svg>,
];

/* ---------- Problem / Solution ---------- */
function ProblemSolution({ c, ar }: { c: Content; ar: boolean }) {
  return (
    <section className="py-20 bg-background">
      <div className="mx-auto max-w-7xl px-4">
        <div className="lg:grid lg:grid-cols-2 lg:gap-12 items-center">
          <div className="lg:order-2 rtl:lg:order-1">
            <h2 className="text-3xl font-bold tracking-tight">{c.problemSolution.title}</h2>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">{c.problemSolution.solution}</p>
          </div>
          <div className="lg:order-1 rtl:lg:order-2 grid gap-4">
            <CardPair label={c.problemSolution.problemLabel} text={c.problemSolution.problem} accent="bg-danger/10 text-danger border-danger/20" />
            <CardPair label={c.problemSolution.solutionLabel} text={c.problemSolution.solution} accent="bg-primary/10 text-primary border-primary/20" />
          </div>
        </div>
      </div>
    </section>
  );
}

function CardPair({ label, text, accent }: { label: string; text: string; accent: string }) {
  return (
    <div className={`rounded-xl border p-5 ${accent}`}>
      <h3 className="text-sm font-semibold">{label}</h3>
      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{text}</p>
    </div>
  );
}

/* ---------- Features ---------- */
function Features({ c, ar, locale }: { c: Content; ar: boolean; locale: string }) {
  const imgs: Record<string, string> = {
    'متجر كامل': '/marketing/store-aura-meridian-desktop.png',
    '12+ قالباً': '/marketing/store-aura-gallery-desktop.png',
    واتساب: '/marketing/dashboard-orders-desktop.png',
    'تتبع الطلب': '/marketing/store-aura-meridian-mobile.png',
    'السلات المتروكة': '/marketing/dashboard-abandoned-desktop.png',
    'تسوية الدفع عند الاستلام': '/marketing/dashboard-cod-desktop.png',
    'إدارة كاملة': '/marketing/dashboard-products-desktop.png',
  };
  return (
    <section id="features" className="py-20 bg-card border-y border-border">
      <div className="mx-auto max-w-7xl px-4">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold tracking-tight">{c.features.title}</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {c.features.items.map((item, i) => {
            const img = imgs[item.title] ?? '/marketing/og-1200x630.png';
            return (
              <FeatureCard key={i} item={item} img={img} ar={ar} />
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FeatureCard({ item, img, ar }: { item: { title: string; desc: string }; img: string; ar: boolean }) {
  return (
    <div className="group rounded-2xl border border-border bg-background p-6 hover:border-primary/50 transition">
      <div className="mb-4 rounded-xl overflow-hidden bg-card border border-border">
        <Image src={img} alt={item.title} fill sizes="(max-width: 768px) 320px, 280px" className="object-cover aspect-[4/3]" loading="lazy" />
      </div>
      <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
      <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
    </div>
  );
}

/* ---------- Dashboard ---------- */
function Dashboard({ c, ar, locale }: { c: Content; ar: boolean; locale: string }) {
  const shots: { label: string; desc: string; img: string }[] = [
    { label: c.dashboard.items[0].label, desc: c.dashboard.items[0].desc, img: '/marketing/dashboard-orders-desktop.png' },
    { label: c.dashboard.items[1].label, desc: c.dashboard.items[1].desc, img: '/marketing/dashboard-products-desktop.png' },
    { label: c.dashboard.items[2].label, desc: c.dashboard.items[2].desc, img: '/marketing/dashboard-appearance-desktop.png' },
    { label: c.dashboard.items[3].label, desc: c.dashboard.items[3].desc, img: '/marketing/dashboard-cod-desktop.png' },
    { label: c.dashboard.items[4].label, desc: c.dashboard.items[4].desc, img: '/marketing/dashboard-abandoned-desktop.png' },
  ];
  return (
    <section className="py-20 bg-background">
      <div className="mx-auto max-w-7xl px-4">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold tracking-tight">{c.dashboard.title}</h2>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">{c.dashboard.intro}</p>
        </div>
        <div className="grid lg:grid-cols-3 gap-8">
          {shots.map((s, i) => (
            <DashboardShot key={i} shot={s} />
          ))}
        </div>
      </div>
    </section>
  );
}

function DashboardShot({ shot }: { shot: { label: string; desc: string; img: string } }) {
  return (
    <div className="relative group rounded-2xl border border-border bg-card p-5 overflow-hidden">
      <div className="rounded-xl overflow-hidden mb-4 border border-border bg-background">
        <Image src={shot.img} alt={shot.label} fill sizes="(max-width: 768px) 320px, 260px" className="object-cover aspect-[4/3]" loading="lazy" />
      </div>
      <h3 className="text-sm font-semibold text-foreground">{shot.label}</h3>
      <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{shot.desc}</p>
    </div>
  );
}

/* ---------- How it works ---------- */
function HowItWorks({ c, ar }: { c: Content; ar: boolean }) {
  return (
    <section id="how-it-works" className="py-20 bg-card border-y border-border">
      <div className="mx-auto max-w-7xl px-4">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold tracking-tight">{c.howItWorks.title}</h2>
        </div>
        <ol className="grid md:grid-cols-3 gap-8" role="list">
          {c.howItWorks.steps.map((step, i) => (
            <li key={i} className="rounded-2xl border border-border p-8 text-center">
              <div className="inline-flex size-10 items-center justify-center rounded-full border border-primary bg-primary text-primary-foreground font-bold mb-4">
                {i + 1}
              </div>
              <h3 className="text-lg font-semibold text-foreground">{step.title}</h3>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- For Iraq ---------- */
function ForIraq({ c, ar }: { c: Content; ar: boolean }) {
  return (
    <section className="py-20 bg-background">
      <div className="mx-auto max-w-7xl px-4">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold tracking-tight">{c.forIraq.title}</h2>
        </div>
        <ul className="grid md:grid-cols-3 lg:grid-cols-6 gap-6" role="list">
          {c.forIraq.items.map((item, i) => (
            <li key={i} className="rounded-xl border border-border p-5 text-center">
              <h3 className="text-sm font-semibold text-foreground">{item.label}</h3>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- CTA ---------- */
function CTA({ c, ar, locale }: { c: Content; ar: boolean; locale: string }) {
  const contact = brandHasContact();
  return (
    <section className="py-24 rounded-2xl border border-border bg-primary text-primary-foreground mx-auto max-w-7xl px-4">
      <div className="text-center md:text-left md:grid md:grid-cols-2 md:items-center md:gap-10 md:text-start">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{c.cta.title}</h2>
          <p className="mt-4 text-primary/90">{c.cta.desc}</p>
        </div>
        <div className="mt-10 md:mt-0 flex flex-col sm:flex-row items-center justify-center sm:justify-end gap-4">
          <Link href={`/${locale}/register`} className="rounded-xl bg-white px-8 py-4 font-semibold text-primary shadow-xl hover:bg-primary/5 transition">
            {c.cta.button}
          </Link>
          <Link href={`/${locale}/login`} className="rounded-xl border border-white/30 bg-white/10 px-8 py-4 font-semibold text-white hover:bg-white/20 transition">
            {c.cta.link}
          </Link>
          {contact && (
            <a href={brandWhatsAppLink()} className="rounded-xl border border-white/30 bg-white/10 px-8 py-4 font-semibold text-white hover:bg-white/20 transition" target="_blank" rel="noopener">
              {ar ? 'تواصل عبر واتساب' : 'Contact via WhatsApp'}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- Footer ---------- */
function Footer({ c, ar, locale }: { c: Content; ar: boolean; locale: string }) {
  return (
    <footer className="border-t border-border bg-background py-12">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-col lg:flex-row gap-12 border-b border-border pb-10 mb-10">
          <div>
            <span className="font-semibold text-foreground">{ar ? brand.nameAr : brand.nameEn}</span>
            <p className="mt-2 text-sm text-muted-foreground max-w-md">{c.footer.tagline}</p>
          </div>
          <nav className="flex flex-col lg:flex-auto lg:grid lg:grid-cols-3 gap-8 text-sm">
            <div className="space-y-3">
              <Link href="#features" className="text-muted-foreground hover:text-foreground transition">{c.footer.links.features}</Link>
              <Link href="#themes" className="text-muted-foreground hover:text-foreground transition">{c.footer.links.themes}</Link>
              {brandHasContact() && (
                <a href={brandMailto()} className="text-muted-foreground hover:text-foreground transition" target="_blank" rel="noopener">
                  {c.footer.links.contact}
                </a>
              )}
            </div>
            <div className="space-y-3">
              <Link href={`/${locale}/login`} className="text-muted-foreground hover:text-foreground transition">{c.footer.links.login}</Link>
              <Link href={`/${locale}/register`} className="text-muted-foreground hover:text-foreground transition">{c.footer.links.register}</Link>
            </div>
            <div className="space-y-3">
              <Link href={`/${locale}/privacy`} className="text-muted-foreground hover:text-foreground transition">{c.footer.links.privacy}</Link>
              <Link href={`/${locale}/terms`} className="text-muted-foreground hover:text-foreground transition">{c.footer.links.terms}</Link>
            </div>
          </nav>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {c.footer.rights} {PLATFORM_YEAR} {ar ? brand.nameAr : brand.nameEn}.
        </p>
      </div>
    </footer>
  );
}
