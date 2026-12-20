// REVIEW-FIX: added unit tests for appearance validation and helpers
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_APPEARANCE,
  isValidHex,
  isValidMotionLevel,
  isValidRadiusStyle,
  mergeAppearance,
  resolveRadius,
} from './appearance';

describe('appearance helpers', () => {
  it('validates hex colors and rejects CSS/XSS payloads', () => {
    expect(isValidHex('#1d3557')).toBe(true);
    expect(isValidHex('#fff')).toBe(true);
    expect(isValidHex('javascript:alert(1)')).toBe(false);
    expect(isValidHex('red')).toBe(false);
    expect(isValidHex('#12345')).toBe(false);
    expect(isValidHex(null)).toBe(false);
  });

  it('validates radius styles and motion levels', () => {
    expect(isValidRadiusStyle('sharp')).toBe(true);
    expect(isValidRadiusStyle('soft')).toBe(true);
    expect(isValidRadiusStyle('round')).toBe(true);
    expect(isValidRadiusStyle('pill')).toBe(false);

    expect(isValidMotionLevel('full')).toBe(true);
    expect(isValidMotionLevel('reduced')).toBe(true);
    expect(isValidMotionLevel('off')).toBe(true);
    expect(isValidMotionLevel('none')).toBe(false);
  });

  it('resolves radius values with soft fallback', () => {
    expect(resolveRadius('sharp')).toBe('2px');
    expect(resolveRadius('soft')).toBe('12px');
    expect(resolveRadius('round')).toBe('22px');
    expect(resolveRadius(null)).toBe('12px');
  });

  it('merges appearance overrides over base', () => {
    const merged = mergeAppearance(DEFAULT_APPEARANCE, {
      primaryColor: '#123456',
      radiusStyle: 'round',
    });
    expect(merged.primaryColor).toBe('#123456');
    expect(merged.radiusStyle).toBe('round');
    expect(merged.motionLevel).toBe('full');
  });
});
