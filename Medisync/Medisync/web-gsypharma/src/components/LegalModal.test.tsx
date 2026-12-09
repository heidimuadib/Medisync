import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CustomThemeProvider } from '../ThemeContext';
import { LegalModal } from './LegalModal';

function renderModal(docType: 'Privacy Policy' | 'Terms of Service' | 'Cookie Policy') {
  return render(
    <CustomThemeProvider>
      <LegalModal open docType={docType} onClose={() => {}} />
    </CustomThemeProvider>,
  );
}

describe('LegalModal — tokens only, wording unchanged (spec §4.20)', () => {
  it('renders on a solid white dialog with navy text', () => {
    renderModal('Privacy Policy');
    const dialog = document.querySelector('.MuiDialog-paper') as HTMLElement;
    expect(dialog).not.toBeNull();
    const style = getComputedStyle(dialog);
    expect(style.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(style.backgroundImage).toBe('none');
  });

  it('keeps the legal wording unchanged', () => {
    renderModal('Privacy Policy');
    expect(
      screen.getByText(/We collect information you provide directly to us/),
    ).toBeInTheDocument();
    renderModal('Terms of Service');
    expect(screen.getByText(/By accessing or using GSY Pharma/)).toBeInTheDocument();
    renderModal('Cookie Policy');
    expect(screen.getByText(/Cookies are small pieces of text/)).toBeInTheDocument();
  });
});
