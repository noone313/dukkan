// FIX: food theme - index.tsx only wires meta, tokens and components
'use client';

import type { ThemeDefinition } from '../types';
import { foodMeta } from './meta';
import { foodFonts, foodPalette, foodTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const food: ThemeDefinition = {
  id: foodMeta.id,
  name: foodMeta.name,
  tagline: foodMeta.tagline,
  tokens: { ...foodTokens },
  fonts: {
    displayAr: foodFonts.displayAr,
    displayEn: foodFonts.displayEn,
    ar: [...foodFonts.ar],
    en: [...foodFonts.en],
  },
  palette: {
    primary: [...foodPalette.primary],
    accent: [...foodPalette.accent],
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

export default food;
