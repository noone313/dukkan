// FIX: market modular architecture - index.tsx only wires meta, tokens and components
'use client';

import type { ThemeDefinition } from '../types';
import { marketMeta } from './meta';
import { marketFonts, marketPalette, marketTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const market: ThemeDefinition = {
  id: marketMeta.id,
  name: marketMeta.name,
  tagline: marketMeta.tagline,
  tokens: { ...marketTokens },
  fonts: {
    displayAr: marketFonts.displayAr,
    displayEn: marketFonts.displayEn,
    ar: [...marketFonts.ar],
    en: [...marketFonts.en],
  },
  palette: {
    primary: [...marketPalette.primary],
    accent: [...marketPalette.accent],
  },
  AnnouncementBar,
  Header,
  Hero,
  CategoryStrip,
  ProductCard,
  ProductGridSection,
  Home,
  Listing,
  ProductPage,
  Footer,
};

export default market;
