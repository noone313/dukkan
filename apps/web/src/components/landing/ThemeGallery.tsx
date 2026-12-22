'use client';

import Image from 'next/image';
import { useState } from 'react';

type ThemeDef = {
  id: string;
  nameAr: string;
  nameEn: string;
  category: string;
  desktop: string;
  mobile: string;
};

const THEMES: ThemeDef[] = [
  { id: 'meridian', nameAr: 'مريديان', nameEn: 'Meridian', category: 'general', desktop: '/marketing/store-aura-meridian-desktop.png', mobile: '/marketing/store-aura-meridian-mobile.png' },
  { id: 'gallery', nameAr: 'جالري', nameEn: 'Gallery', category: 'home', desktop: '/marketing/store-aura-gallery-desktop.png', mobile: '/marketing/store-aura-gallery-mobile.png' },
  { id: 'market', nameAr: 'ماركت', nameEn: 'Market', category: 'general', desktop: '/marketing/store-aura-market-desktop.png', mobile: '/marketing/store-aura-market-mobile.png' },
  { id: 'journal', nameAr: 'جورنال', nameEn: 'Journal', category: 'books', desktop: '/marketing/store-aura-journal-desktop.png', mobile: '/marketing/store-aura-journal-mobile.png' },
  { id: 'boutique', nameAr: 'بوتيك', nameEn: 'Boutique', category: 'fashion', desktop: '/marketing/store-aura-boutique-desktop.png', mobile: '/marketing/store-aura-boutique-mobile.png' },
  { id: 'minimal', nameAr: 'مينمال', nameEn: 'Minimal', category: 'general', desktop: '/marketing/store-aura-minimal-desktop.png', mobile: '/marketing/store-aura-minimal-mobile.png' },
  { id: 'food', nameAr: 'فود', nameEn: 'Food', category: 'food', desktop: '/marketing/store-aura-food-desktop.png', mobile: '/marketing/store-aura-food-mobile.png' },
  { id: 'souq', nameAr: 'سوق', nameEn: 'Souq', category: 'general', desktop: '/marketing/store-aura-souq-desktop.png', mobile: '/marketing/store-aura-souq-mobile.png' },
];

export function ThemeGallery({ ar, c }: { ar: boolean; c: { themes: { categories: Record<string, string>; all: string; title: string; intro: string } } }) {
  const categoryKeys = ['all', ...Object.keys(c.themes.categories).filter((k) => k !== 'all')];
  const [active, setActive] = useState('all');

  const visible = active === 'all' ? THEMES : THEMES.filter((t) => t.category === active);
  const catLabel = (k: string) => c.themes.categories[k] ?? k;

  return (
    <section id="themes" className="py-20 bg-card border-y border-border">
      <div className="mx-auto max-w-7xl px-4">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold tracking-tight">{c.themes.title}</h2>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">{c.themes.intro}</p>
        </div>
        <div className="mb-10 flex flex-wrap justify-center gap-2" role="tablist" aria-label="theme categories">
          {categoryKeys.map((cat) => (
            <button
              key={cat}
              role="tab"
              aria-selected={active === cat}
              onClick={() => setActive(cat)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                active === cat
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-muted-foreground hover:bg-secondary'
              }`}
            >
              {cat === 'all' ? c.themes.all : catLabel(cat)}
            </button>
          ))}
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((t) => (
            <article key={t.id} className="overflow-hidden rounded-2xl border border-border bg-background">
              <div className="relative aspect-[16/10] bg-card">
                <Image src={t.desktop} alt={t.nameEn} fill sizes="(max-width: 768px) 100vw, 320px" className="object-cover" loading="lazy" />
              </div>
              <div className="relative -mt-28 mx-4 w-40 max-w-full rounded-xl border border-border bg-card p-1.5 shadow-lg">
                <div className="relative aspect-[9/16] overflow-hidden rounded-lg bg-card">
                  <Image src={t.mobile} alt={`${t.nameEn} mobile`} fill sizes="(max-width: 768px) 100vw, 160px" className="object-cover" loading="lazy" />
                </div>
              </div>
              <div className="px-5 py-4">
                <h3 className="font-semibold text-foreground">{ar ? t.nameAr : t.nameEn}</h3>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {catLabel(t.category)} · {ar ? 'ديسكتوب + موبايل' : 'desktop + mobile'}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
