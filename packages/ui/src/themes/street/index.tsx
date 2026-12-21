// FIX: street theme - index.tsx only wires meta, tokens and components
'use client';

import type { ThemeDefinition } from '../types';
import { streetMeta } from './meta';
import { streetFonts, streetPalette, streetTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const street: ThemeDefinition = {
  id: streetMeta.id,
  name: streetMeta.name,
  tagline: streetMeta.tagline,
  tokens: { ...streetTokens },
  fonts: {
    displayAr: streetFonts.displayAr,
    displayEn: streetFonts.displayEn,
    ar: [...streetFonts.ar],
    en: [...streetFonts.en],
  },
  palette: {
    primary: [...streetPalette.primary],
    accent: [...streetPalette.accent],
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

export default street;
