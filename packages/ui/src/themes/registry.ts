import type { ThemeDefinition } from './types';

export interface ThemeMeta {
  id: string;
  name: string;
  tagline: { ar: string; en: string };
  previewImage?: string;
}

export interface ThemeRegistryEntry extends ThemeMeta {
  component: ThemeDefinition;
}

export class ThemeRegistry {
  private themes = new Map<string, ThemeDefinition>();

  register(id: string, theme: ThemeDefinition) {
    this.themes.set(id, theme);
    return this;
  }

  get(id: string | null | undefined): ThemeDefinition | null {
    return id ? (this.themes.get(id) ?? null) : null;
  }

  getOrDefault(id: string | null | undefined, defaultId = 'meridian'): ThemeDefinition {
    return this.get(id) ?? this.themes.get(defaultId)!;
  }

  ids(): string[] {
    return Array.from(this.themes.keys());
  }

  entries(): ThemeRegistryEntry[] {
    // REVIEW-FIX: removed `as any` cast; construct ThemeRegistryEntry explicitly from ThemeDefinition
    return Array.from(this.themes.entries()).map(([id, component]) => ({
      id,
      name: component.name,
      tagline: component.tagline,
      component,
    }));
  }
}

export const themeRegistry = new ThemeRegistry();
