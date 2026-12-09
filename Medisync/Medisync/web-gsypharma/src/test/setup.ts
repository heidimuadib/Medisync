import '@testing-library/jest-dom/vitest';

/**
 * Test setup: jsdom has no window.matchMedia. This mock evaluates
 * min-width / max-width queries against a configurable viewport width
 * (default 1024px) and honours prefers-reduced-motion when tests set it.
 *
 * Tests control it via:
 *   setViewportWidth(390)            — simulate a phone
 *   setPrefersReducedMotion(true)    — simulate reduced motion
 */
let viewportWidth = 1024;
let prefersReducedMotion = false;

export function setViewportWidth(width: number) {
  viewportWidth = width;
  // jsdom evaluates @media rules in stylesheets against window.innerWidth,
  // which is separate from the matchMedia mock above. Keep them in sync so
  // MUI responsive `display` rules behave like a real viewport.
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  });
}

export function setPrefersReducedMotion(value: boolean) {
  prefersReducedMotion = value;
}

function evaluateQuery(query: string): boolean {
  if (query.includes('prefers-reduced-motion')) {
    return query.includes('reduce') ? prefersReducedMotion : !prefersReducedMotion;
  }
  const minMatch = query.match(/min-width:\s*([\d.]+)px/);
  if (minMatch) return viewportWidth >= parseFloat(minMatch[1]);
  const maxMatch = query.match(/max-width:\s*([\d.]+)px/);
  if (maxMatch) return viewportWidth <= parseFloat(maxMatch[1]);
  return false;
}

const listeners = new Set<(e: MediaQueryListEvent) => void>();

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string): MediaQueryList => {
    const mql = {
      matches: evaluateQuery(query),
      media: query,
      onchange: null,
      addListener: (cb: (e: MediaQueryListEvent) => void) => listeners.add(cb),
      removeListener: (cb: (e: MediaQueryListEvent) => void) => listeners.delete(cb),
      addEventListener: (_type: string, cb: (e: MediaQueryListEvent) => void) => listeners.add(cb),
      removeEventListener: (_type: string, cb: (e: MediaQueryListEvent) => void) => listeners.delete(cb),
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
    return mql;
  },
});

beforeEach(() => {
  viewportWidth = 1024;
  prefersReducedMotion = false;
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: 1024,
  });
  document.body.className = '';
  document.documentElement.style.cssText = '';
});
