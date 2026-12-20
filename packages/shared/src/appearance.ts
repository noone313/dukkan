export type RadiusStyle = 'sharp' | 'soft' | 'round';
export type MotionLevel = 'full' | 'reduced' | 'off';

export interface AppearanceOverrides {
  primaryColor?: string | null;
  accentColor?: string | null;
  backgroundColor?: string | null;
  textColor?: string | null;
  radiusStyle?: RadiusStyle | null;
  motionLevel?: MotionLevel | null;
  fontAr?: string | null;
  fontEn?: string | null;
}

export interface AppearancePreset {
  id: string;
  name: { ar: string; en: string };
  primaryColor: string;
  accentColor: string;
  radiusStyle: RadiusStyle;
}

export const RADIUS_STYLES: Record<RadiusStyle, string> = {
  sharp: '2px',
  soft: '12px',
  round: '22px',
};

export const DEFAULT_APPEARANCE: Required<AppearanceOverrides> = {
  primaryColor: null,
  accentColor: null,
  backgroundColor: null,
  textColor: null,
  radiusStyle: 'soft',
  motionLevel: 'full',
  fontAr: null,
  fontEn: null,
};

const HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isValidHex(value: string | null | undefined): value is string {
  return typeof value === 'string' && HEX.test(value);
}

export function isValidRadiusStyle(value: string | null | undefined): value is RadiusStyle {
  return value === 'sharp' || value === 'soft' || value === 'round';
}

export function isValidMotionLevel(value: string | null | undefined): value is MotionLevel {
  return value === 'full' || value === 'reduced' || value === 'off';
}

export function resolveRadius(style: RadiusStyle | null | undefined): string {
  return RADIUS_STYLES[isValidRadiusStyle(style) ? style : 'soft'];
}

export function mergeAppearance(base: AppearanceOverrides, overrides: AppearanceOverrides): AppearanceOverrides {
  return {
    primaryColor: overrides.primaryColor ?? base.primaryColor,
    accentColor: overrides.accentColor ?? base.accentColor,
    backgroundColor: overrides.backgroundColor ?? base.backgroundColor,
    textColor: overrides.textColor ?? base.textColor,
    radiusStyle: overrides.radiusStyle ?? base.radiusStyle,
    motionLevel: overrides.motionLevel ?? base.motionLevel,
    fontAr: overrides.fontAr ?? base.fontAr,
    fontEn: overrides.fontEn ?? base.fontEn,
  };
}
