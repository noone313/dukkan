// bazaar theme - wiring only: meta, tokens, chrome and page compositions
'use client';

import type { ThemeDefinition } from '../types';
import { bazaarMeta } from './meta';
import { bazaarFonts, bazaarPalette, bazaarTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const bazaar: ThemeDefinition = {
  id: bazaarMeta.id,
  name: bazaarMeta.name,
  tagline: bazaarMeta.tagline,
  tokens: { ...bazaarTokens },
  fonts: {
    displayAr: bazaarFonts.displayAr,
    displayEn: bazaarFonts.displayEn,
    ar: [...bazaarFonts.ar],
    en: [...bazaarFonts.en],
  },
  palette: {
    primary: [...bazaarPalette.primary],
    accent: [...bazaarPalette.accent],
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

export default bazaar;
