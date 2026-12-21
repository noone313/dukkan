// souq theme - wiring only: meta, tokens, chrome and page compositions
'use client';

import type { ThemeDefinition } from '../types';
import { souqMeta } from './meta';
import { souqFonts, souqPalette, souqTokens } from './tokens';
import { AnnouncementBar, Footer, Header, MobileNav } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const souq: ThemeDefinition = {
  id: souqMeta.id,
  name: souqMeta.name,
  tagline: souqMeta.tagline,
  tokens: { ...souqTokens },
  fonts: {
    displayAr: souqFonts.displayAr,
    displayEn: souqFonts.displayEn,
    ar: [...souqFonts.ar],
    en: [...souqFonts.en],
  },
  palette: {
    primary: [...souqPalette.primary],
    accent: [...souqPalette.accent],
  },
  AnnouncementBar,
  Header,
  MobileNav,
  Hero,
  CategoryStrip,
  ProductCard,
  ProductGridSection,
  Home,
  Listing,
  ProductPage,
  Footer,
};

export default souq;
