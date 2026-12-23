import { afterEach, describe, expect, it, vi } from 'vitest';
import { setupReveal } from './shared';

function makeNode() {
  const classes = new Set<string>();
  const node = { classList: { add: (name: string) => void classes.add(name) } } as unknown as Element;
  return { node, has: (name: string) => classes.has(name) };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Reveal (setupReveal)', () => {
  it('shows children at once and does not throw when IntersectionObserver constructor throws', () => {
    const { node, has } = makeNode();
    class ThrowingIO {
      constructor() {
        throw new TypeError('rootMargin must be specified in absolute length units or percent.');
      }
    }
    vi.stubGlobal('IntersectionObserver', ThrowingIO);
    expect(() => setupReveal(node)).not.toThrow();
    expect(has('is-in')).toBe(true);
  });

  it('shows children at once when IntersectionObserver is unavailable', () => {
    const { node, has } = makeNode();
    vi.stubGlobal('IntersectionObserver', undefined);
    expect(() => setupReveal(node)).not.toThrow();
    expect(has('is-in')).toBe(true);
  });

  it('shows content at once when the user prefers reduced motion', () => {
    const { node, has } = makeNode();
    const ctor = vi.fn();
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    vi.stubGlobal('IntersectionObserver', ctor);
    expect(() => setupReveal(node)).not.toThrow();
    expect(has('is-in')).toBe(true);
    expect(ctor).not.toHaveBeenCalled();
  });

  it('uses a valid rootMargin and reveals the node on intersection', () => {
    const { node, has } = makeNode();
    let options: IntersectionObserverInit | undefined;
    let callback: IntersectionObserverCallback | undefined;
    let observed: Element | null = null;
    const disconnect = vi.fn();
    class MockIO {
      constructor(cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) {
        callback = cb;
        options = opts;
      }
      observe(el: Element) {
        observed = el;
      }
      unobserve() {}
      disconnect() {
        disconnect();
      }
    }
    vi.stubGlobal('IntersectionObserver', MockIO);
    const cleanup = setupReveal(node);
    expect(options?.rootMargin).toBe('0px 0px -8% 0px');
    for (const token of (options?.rootMargin ?? '').split(' ')) {
      expect(token).toMatch(/^-?\d+(?:\.\d+)?(?:px|%)$/);
    }
    expect(observed).toBe(node);
    expect(has('is-in')).toBe(false);
    callback?.([{ isIntersecting: true, target: node } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(has('is-in')).toBe(true);
    cleanup();
    expect(disconnect).toHaveBeenCalled();
  });
});
