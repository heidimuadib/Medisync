import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { StaffProfileScreen } from './StaffProfileScreen';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

import mockedApi from '../../../api';

function mockApi() {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/auth/me') {
      return Promise.resolve({
        data: {
          first_name: 'Ana',
          last_name: 'Reyes',
          email: 'ana@gsy.ph',
          phone_number: '09171234567',
          gender: 'FEMALE',
          address: 'Barangay 1, Cebu City, Cebu',
          date_of_birth: '1985-01-01',
          // No role or department on the record: nothing invented may fill in.
        },
      });
    }
    return Promise.resolve({ data: {} });
  });
}

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={['/staff/profile']}>
      <CustomThemeProvider>
        <StaffProfileScreen />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderedCss() {
  return [...document.querySelectorAll('style')]
    .map((s) => s.textContent ?? '')
    .join('\n');
}

describe('T-STF — staff profile (spec §4.19)', () => {
  let alertSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    localStorage.clear();
    localStorage.setItem(
      'user',
      JSON.stringify({
        first_name: 'Ana',
        last_name: 'Reyes',
        email: 'ana@gsy.ph',
        profile_picture_url: '',
      }),
    );
    alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    mockApi();
  });

  afterEach(() => {
    alertSpy.mockRestore();
    vi.restoreAllMocks();
  });

  it('T-STF-06a: a failed avatar upload never calls window.alert — it shows an inline error', async () => {
    vi.mocked(mockedApi.post).mockRejectedValue(new Error('upload failed'));
    const { container } = renderProfile();
    expect(await screen.findByText('My Profile')).toBeInTheDocument();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).not.toBeNull();
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'avatar.png', { type: 'image/png' })] },
    });
    expect(
      await screen.findByText('Failed to upload profile picture'),
    ).toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();
    expect(mockedApi.post).toHaveBeenCalledWith(
      '/users/me/profile-picture',
      expect.any(FormData),
      expect.objectContaining({ headers: { 'Content-Type': 'multipart/form-data' } }),
    );
  });

  it('T-STF-06b: no invented staff data — no mock role, department, or email fills in', async () => {
    renderProfile();
    await screen.findByText('My Profile');
    // The old mock profile filled these in when the record had none.
    expect(screen.queryByText('Eleanor Rigby')).toBeNull();
    expect(screen.queryByText('Clinical Staff')).toBeNull();
    expect(screen.queryByText('Triage & Queueing')).toBeNull();
    expect(screen.queryByText('e.rigby@gsypharma.com')).toBeNull();
    expect(screen.queryByText('EMP-9021')).toBeNull();
    expect(screen.queryByText('GSY Main Clinic - Medical Hub')).toBeNull();
    // Real data from the mocked endpoint renders instead.
    expect(screen.getByText('Ana Reyes')).toBeInTheDocument();
  });

  it('T-STF-06c: the profile page has no gradient, glass, or purple', async () => {
    renderProfile();
    await screen.findByText('My Profile');
    const css = renderedCss();
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/#8b5cf6/);
  });
});
