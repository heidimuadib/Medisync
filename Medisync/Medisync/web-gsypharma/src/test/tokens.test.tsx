import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { useEffect } from 'react';
import { useTheme } from '@mui/material';
import type { Theme } from '@mui/material';
import { CustomThemeProvider } from '../ThemeContext';
import indexCss from '../index.css?raw';
import indexHtml from '../../index.html?raw';
import buttonCss from '../components/Button.css?raw';
import cardCss from '../components/Card.css?raw';
import navbarCss from '../components/Navbar.css?raw';

// Mutable box so the probe can hand the theme out to the test. The write
// happens in an effect, which is the pattern the react-hooks rules allow.
const themeBox: { current: Theme | null } = { current: null };

const ThemeProbe = () => {
  const theme = useTheme();
  useEffect(() => {
    themeBox.current = theme;
  }, [theme]);
  return null;
};

function renderTheme() {
  themeBox.current = null;
  render(
    <CustomThemeProvider>
      <ThemeProbe />
    </CustomThemeProvider>,
  );
  if (!themeBox.current) throw new Error('theme was not captured');
  return themeBox.current;
}

describe('T-TOK — tokens (spec §3)', () => {
  it('T-TOK-01: light only — white background #ffffff, navy text #0f172a', () => {
    const theme = renderTheme();
    expect(theme.palette.mode).toBe('light');
    expect(theme.palette.background.default).toBe('#ffffff');
    expect(theme.palette.background.paper).toBe('#ffffff');
    expect(theme.palette.text.primary).toBe('#0f172a');
    expect(theme.palette.text.secondary).toBe('#475569');
    // No dark surfaces leak through the theme
    expect(JSON.stringify(theme.palette)).not.toMatch(/#040914|#0a1128|#030711/);
  });

  it('T-TOK-02: no purple — secondary is not #8b5cf6 anywhere in the theme', () => {
    const theme = renderTheme();
    expect(theme.palette.secondary.main).not.toBe('#8b5cf6');
    expect(JSON.stringify(theme.palette)).not.toMatch(/#8b5cf6|#863bff|purple/i);
  });

  it('T-TOK-03: no gradient in the global stylesheet', () => {
    expect(indexCss).not.toMatch(/linear-gradient|radial-gradient/);
  });

  it('T-TOK-04: no glass in the global stylesheet or the theme paper', () => {
    const theme = renderTheme();
    expect(indexCss).not.toMatch(/backdrop-filter|backdropFilter|glass-panel/);
    expect(indexCss).not.toMatch(/rgba\(12,\s*19,\s*45,\s*0\.5\)/);
    const paper = theme.components?.MuiPaper?.styleOverrides as
      | { root?: Record<string, unknown> }
      | undefined;
    expect(paper?.root?.backdropFilter).toBeUndefined();
  });

  it('T-TOK-05: no glow in the global stylesheet', () => {
    expect(indexCss).not.toMatch(/text-shadow|glow-text|drop-shadow/);
    expect(indexCss).not.toMatch(/0 0 20px rgba\(59,\s*130,\s*246/);
  });

  it('T-TOK-06: visible :focus-visible ring, never a bare outline removal', () => {
    for (const css of [buttonCss, cardCss, indexCss]) {
      expect(css).not.toMatch(/outline:\s*none/);
    }
    expect(buttonCss).toMatch(/:focus-visible/);
    expect(buttonCss).toMatch(/#3b82f6/);
    expect(indexCss).toMatch(/:focus-visible/);
  });

  it('T-TOK-07: reduced motion — every animation has a prefers-reduced-motion fallback', () => {
    expect(indexCss).toMatch(/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/);
    expect(indexCss).toMatch(/animation:\s*none/);
    // No looping keyframes left in the global stylesheet
    expect(indexCss).not.toMatch(/@keyframes\s+(shimmer|float|floatSlow|pulseGlow|slideUpFade)/);
  });

  it('T-TOK: radius is sharp (4–6px) and the font stack is kept', () => {
    expect(indexCss).not.toMatch(/--radius-(sm|md|lg|xl):\s*(1[0-9]|2[0-9]|3[0-9])px/);
    expect(indexCss).toMatch(/Outfit/);
    expect(indexCss).toMatch(/Inter/);
  });

  it('T-TOK: Navbar.css carries no dark glass styles', () => {
    expect(navbarCss).not.toMatch(/linear-gradient|radial-gradient|backdrop-filter|text-shadow/);
    expect(navbarCss).not.toMatch(/#040914|#8b5cf6/);
  });

  it('T-TOK-08: favicon points at the real logo, never favicon.svg', () => {
    expect(indexHtml).toMatch(/rel="icon"[^>]*gsypharma_logo\.png/);
    expect(indexHtml).not.toMatch(/favicon\.svg/);
  });
});
