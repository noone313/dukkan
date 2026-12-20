// FIX: journal modular architecture - index.tsx only wires meta, tokens and components
'use client';

import type { ThemeDefinition } from '../types';
import { journalMeta } from './meta';
import { journalFonts, journalPalette, journalTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const journal: ThemeDefinition = {
  id: journalMeta.id,
  name: journalMeta.name,
  tagline: journalMeta.tagline,
  tokens: { ...journalTokens },
  fonts: {
    displayAr: journalFonts.displayAr,
    displayEn: journalFonts.displayEn,
    ar: [...journalFonts.ar],
    en: [...journalFonts.en],
  },
  palette: {
    primary: [...journalPalette.primary],
    accent: [...journalPalette.accent],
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

export default journal;
