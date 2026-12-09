import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { GlobalLayout } from './GlobalLayout';
import { CustomThemeProvider } from '../ThemeContext';

const LocationProbe = () => {
  const loc = useLocation();
  return (
    <div data-testid="location">
      {loc.pathname}
      {loc.search}
    </div>
  );
};

function renderLayout(onLoginClick?: () => void) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <CustomThemeProvider>
        <Routes>
          <Route
            path="*"
            element={
              <GlobalLayout onLoginClick={onLoginClick}>
                <LocationProbe />
              </GlobalLayout>
            }
          />
        </Routes>
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

describe('GlobalLayout — shared chrome (spec §4.20)', () => {
  it('T-TOK-08: footer renders the real logo image', () => {
    renderLayout();
    const logos = screen.getAllByAltText('GSY Pharma Logo');
    expect(logos.length).toBeGreaterThanOrEqual(2); // header + footer
    for (const logo of logos) {
      expect(logo.getAttribute('src')).toBe('/gsypharma_logo.png');
    }
  });

  it('T-TOK-09: footer portals go to three distinct destinations', async () => {
    const user = userEvent.setup();
    const onLoginClick = vi.fn();
    renderLayout(onLoginClick);

    // Patient Login uses the patient login entry (the login handler).
    await user.click(screen.getByRole('button', { name: 'Patient Login' }));
    expect(onLoginClick).toHaveBeenCalledTimes(1);

    // Doctor Portal goes to the doctor login entry, not the patient one.
    await user.click(screen.getByRole('button', { name: 'Doctor Portal' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/login?portal=doctor');

    // Staff Dashboard goes to the staff login entry, not the patient one.
    await user.click(screen.getByRole('button', { name: 'Staff Dashboard' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/login?portal=staff');
  });

  it('T-TOK-09: without a login handler, Patient Login navigates to /login', async () => {
    const user = userEvent.setup();
    renderLayout(undefined);
    await user.click(screen.getByRole('button', { name: 'Patient Login' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/login');
  });

  it('T-TOK-10: footer copy names what the clinic does — no "Premier healthcare technology provider"', () => {
    renderLayout();
    expect(document.body.textContent).not.toMatch(/Premier healthcare technology provider/);
    expect(document.body.textContent).not.toMatch(/Bank-Grade|thousands of patients|End-to-End Encryption/);
    expect(screen.getAllByText('GSY Pharma').length).toBeGreaterThanOrEqual(2);
  });

  it('T-TOK-03/04/05: footer is solid white, no glass, no gradient, no glow brand text', () => {
    renderLayout();
    const footer = document.querySelector('footer') as HTMLElement;
    const style = getComputedStyle(footer);
    expect(style.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(style.backgroundImage).toBe('none');
    // jsdom reports an unset backdrop-filter as 'none'
    expect(style.backdropFilter ?? '').toBe('none');
    const brand = screen.getAllByText('GSY Pharma')[0];
    expect(getComputedStyle(brand).textShadow).toBe('none');
  });

  it('keeps the Legal column and the copyright line', async () => {
    const user = userEvent.setup();
    renderLayout();
    for (const label of ['Privacy Policy', 'Terms of Service', 'Cookie Policy']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
    expect(document.body.textContent).toMatch(/© \d{4} GSY Pharma\. All rights reserved\./);
    await user.click(screen.getByRole('button', { name: 'Privacy Policy' }));
    expect(screen.getByText('1. Information We Collect')).toBeInTheDocument();
  });
});
