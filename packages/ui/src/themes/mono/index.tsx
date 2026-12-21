// mono theme - wiring only: meta, tokens, chrome and page compositions
'use client';

import type { ThemeDefinition } from '../types';
import { monoMeta } from './meta';
import { monoFonts, monoPalette, monoTokens } from './tokens';
import { AnnouncementBar, Footer, Header } from './layout';
import { CategoryStrip, Hero, Home, ProductCard, ProductGridSection } from './home';
import { Listing } from './listing';
import { ProductPage } from './product';

const mono: ThemeDefinition = {
  id: monoMeta.id,
  name: monoMeta.name,
  tagline: monoMeta.tagline,
  tokens: { ...monoTokens },
  fonts: {
    displayAr: monoFonts.displayAr,
    displayEn: monoFonts.displayEn,
    ar: [...monoFonts.ar],
    en: [...monoFonts.en],
  },
  palette: {
    primary: [...monoPalette.primary],
    accent: [...monoPalette.accent],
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

export default mono;
