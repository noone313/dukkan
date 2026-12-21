// bloom theme - wiring only: meta, tokens, chrome and page compositions
'use client';

import type { ThemeDefinition } from '../types';
import { bloomMeta } from './meta';
import { bloomFonts, bloomPalette, bloomTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const bloom: ThemeDefinition = {
  id: bloomMeta.id,
  name: bloomMeta.name,
  tagline: bloomMeta.tagline,
  tokens: { ...bloomTokens },
  fonts: {
    displayAr: bloomFonts.displayAr,
    displayEn: bloomFonts.displayEn,
    ar: [...bloomFonts.ar],
    en: [...bloomFonts.en],
  },
  palette: {
    primary: [...bloomPalette.primary],
    accent: [...bloomPalette.accent],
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

export default bloom;
