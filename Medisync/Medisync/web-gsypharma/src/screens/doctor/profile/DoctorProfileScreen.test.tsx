import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { DoctorProfileScreen } from './DoctorProfileScreen';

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
          specialization: 'General Physician',
          department: 'Outpatient Department',
          license_number: 'MD-12345',
          ptr: 'PTR-67890',
        },
      });
    }
    return Promise.resolve({ data: {} });
  });
}

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={['/doctor/profile']}>
      <CustomThemeProvider>
        <DoctorProfileScreen />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderedCss() {
  return [...document.querySelectorAll('style')]
    .map((s) => s.textContent ?? '')
    .join('\n');
}

describe('T-DOC — doctor profile (spec §4.14)', () => {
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

  it('T-DOC-06a: a failed avatar upload never calls window.alert — it shows an inline error', async () => {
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

  it('T-DOC-06b: doctor-specific fields keep their labels and order', async () => {
    renderProfile();
    await screen.findByText('My Profile');
    expect(screen.getByText('Personal Information')).toBeInTheDocument();
    expect(screen.getByText('Professional Credentials')).toBeInTheDocument();
    expect(screen.getByText('Medical License No.')).toBeInTheDocument();
    expect(screen.getByText('MD-12345')).toBeInTheDocument();
    expect(screen.getByText('PTR Number')).toBeInTheDocument();
    expect(screen.getByText('PTR-67890')).toBeInTheDocument();
    expect(screen.getByText('Specialization')).toBeInTheDocument();
    expect(screen.getAllByText('General Physician').length).toBeGreaterThan(0);
    expect(screen.getByText('Account Security')).toBeInTheDocument();
    // The credentials section comes after personal information in the document.
    const body = document.body.innerHTML;
    expect(
      body.indexOf('Personal Information') <
        body.indexOf('Professional Credentials'),
    ).toBe(true);
  });

  it('T-DOC-06c: the profile page has no gradient, glass, or purple', async () => {
    renderProfile();
    await screen.findByText('My Profile');
    const css = renderedCss();
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/#8b5cf6/);
  });
});
