// FIX: minimal theme - index.tsx only wires meta, tokens and components
'use client';

import type { ThemeDefinition } from '../types';
import { minimalMeta } from './meta';
import { minimalFonts, minimalPalette, minimalTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const minimal: ThemeDefinition = {
  id: minimalMeta.id,
  name: minimalMeta.name,
  tagline: minimalMeta.tagline,
  tokens: { ...minimalTokens },
  fonts: {
    displayAr: minimalFonts.displayAr,
    displayEn: minimalFonts.displayEn,
    ar: [...minimalFonts.ar],
    en: [...minimalFonts.en],
  },
  palette: {
    primary: [...minimalPalette.primary],
    accent: [...minimalPalette.accent],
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

export default minimal;
