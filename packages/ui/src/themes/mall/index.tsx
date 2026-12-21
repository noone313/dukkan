// mall theme - wiring only: meta, tokens, chrome and page compositions
'use client';

import type { ThemeDefinition } from '../types';
import { mallMeta } from './meta';
import { mallFonts, mallPalette, mallTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const mall: ThemeDefinition = {
  id: mallMeta.id,
  name: mallMeta.name,
  tagline: mallMeta.tagline,
  tokens: { ...mallTokens },
  fonts: {
    displayAr: mallFonts.displayAr,
    displayEn: mallFonts.displayEn,
    ar: [...mallFonts.ar],
    en: [...mallFonts.en],
  },
  palette: {
    primary: [...mallPalette.primary],
    accent: [...mallPalette.accent],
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

export default mall;
