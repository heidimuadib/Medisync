import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Navbar } from './Navbar';
import { CustomThemeProvider } from '../ThemeContext';
import { setViewportWidth } from '../test/setup';

const APK_URL =
  'https://github.com/heidimuadib/GSY-Pharma---APP/releases/latest/download/GSY.Pharma.apk';

function renderNavbar() {
  return render(
    <MemoryRouter>
      <CustomThemeProvider>
        <Navbar />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

describe('Navbar — shared chrome (spec §4.20)', () => {
  it('T-TOK-08: header renders the real logo image', () => {
    renderNavbar();
    const logo = screen.getByAltText('GSY Pharma Logo');
    expect(logo.tagName).toBe('IMG');
    expect(logo.getAttribute('src')).toBe('/gsypharma_logo.png');
  });

  it('T-TOK-11: Register button is solid #3b82f6, not a gradient', () => {
    renderNavbar();
    const btn = screen.getByRole('button', { name: 'Register' });
    const style = getComputedStyle(btn);
    expect(style.backgroundColor).toBe('rgb(59, 130, 246)');
    expect(style.backgroundImage).toBe('none');
  });

  it('T-TOK-11: "Download App" is plain text with no emoji, same APK URL', () => {
    renderNavbar();
    const link = screen.getByRole('link', { name: 'Download App' });
    expect(link.getAttribute('href')).toBe(APK_URL);
    expect(document.body.textContent).not.toMatch(/📱/);
  });

  it('T-TOK-12: at 390px the header is one sticky row at the top, not a floating pill', () => {
    setViewportWidth(390);
    renderNavbar();
    const header = document.querySelector('header');
    expect(header).not.toBeNull();
    const style = getComputedStyle(header as HTMLElement);
    expect(style.position).toBe('sticky');
    expect(style.top).toBe('0px');
    expect(style.backgroundColor).toBe('rgb(255, 255, 255)');
    // One toolbar row only
    expect(document.querySelectorAll('.MuiToolbar-root')).toHaveLength(1);
  });

  it('T-TOK-03/04: header has no glass, no gradient, no glow', () => {
    renderNavbar();
    const header = document.querySelector('header') as HTMLElement;
    const style = getComputedStyle(header);
    expect(style.backgroundImage).toBe('none');
    expect(style.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(style.backdropFilter ?? '').toBe('none');
  });

  it('keeps the same anchor links', () => {
    renderNavbar();
    for (const label of ['Features', 'Workflow', 'Security', 'About Us']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Log In' })).toBeInTheDocument();
  });
});
