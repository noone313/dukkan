// FIX: boutique theme - index.tsx only wires meta, tokens and components
'use client';

import type { ThemeDefinition } from '../types';
import { boutiqueMeta } from './meta';
import { boutiqueFonts, boutiquePalette, boutiqueTokens } from './tokens';
import { AnnouncementBar, Footer, Header, MobileNav } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const boutique: ThemeDefinition = {
  id: boutiqueMeta.id,
  name: boutiqueMeta.name,
  tagline: boutiqueMeta.tagline,
  tokens: { ...boutiqueTokens },
  fonts: {
    displayAr: boutiqueFonts.displayAr,
    displayEn: boutiqueFonts.displayEn,
    ar: [...boutiqueFonts.ar],
    en: [...boutiqueFonts.en],
  },
  palette: {
    primary: [...boutiquePalette.primary],
    accent: [...boutiquePalette.accent],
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
  MobileNav,
};

export default boutique;
