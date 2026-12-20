// FIX: gallery modular architecture - index.tsx only wires meta, tokens and components
'use client';

import type { ThemeDefinition } from '../types';
import { galleryMeta } from './meta';
import { galleryFonts, galleryPalette, galleryTokens } from './tokens';
import { AnnouncementBar, Footer, Header, MobileNav } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const gallery: ThemeDefinition = {
  id: galleryMeta.id,
  name: galleryMeta.name,
  tagline: galleryMeta.tagline,
  tokens: { ...galleryTokens },
  fonts: {
    displayAr: galleryFonts.displayAr,
    displayEn: galleryFonts.displayEn,
    ar: [...galleryFonts.ar],
    en: [...galleryFonts.en],
  },
  palette: {
    primary: [...galleryPalette.primary],
    accent: [...galleryPalette.accent],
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

export default gallery;
