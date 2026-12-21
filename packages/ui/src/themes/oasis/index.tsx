// oasis theme - wiring only: meta, tokens, chrome and page compositions
'use client';

import type { ThemeDefinition } from '../types';
import { oasisMeta } from './meta';
import { oasisFonts, oasisPalette, oasisTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const oasis: ThemeDefinition = {
  id: oasisMeta.id,
  name: oasisMeta.name,
  tagline: oasisMeta.tagline,
  tokens: { ...oasisTokens },
  fonts: {
    displayAr: oasisFonts.displayAr,
    displayEn: oasisFonts.displayEn,
    ar: [...oasisFonts.ar],
    en: [...oasisFonts.en],
  },
  palette: {
    primary: [...oasisPalette.primary],
    accent: [...oasisPalette.accent],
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

export default oasis;
