import { describe, expect, it } from 'vitest';
import { THEME_IDS, type ThemeId } from './constants';

describe('theme ids', () => {
  it('matches the five registered storefront templates', () => {
    expect([...THEME_IDS].sort()).toEqual(['boutique', 'gallery', 'journal', 'market', 'meridian']);
  });

  it('every id is a valid ThemeId', () => {
    for (const id of THEME_IDS) {
      expect(['meridian', 'gallery', 'market', 'journal', 'boutique']).toContain(id);
    }
  });
});
