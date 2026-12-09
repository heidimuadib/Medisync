import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { PatientProfileScreen } from './PatientProfileScreen';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  const put = vi.fn();
  return { default: { get, post, put }, api: { get, post, put } };
});

import mockedApi from '../../../api';

function mockApi() {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/auth/me') {
      return Promise.resolve({
        data: {
          first_name: 'Ana',
          last_name: 'Santos',
          email: 'ana@example.com',
          phone_number: '09123456789',
          address: 'Barangay 1, Cebu City, Cebu',
          gender: 'FEMALE',
          date_of_birth: '1990-01-01',
        },
      });
    }
    if (url === '/patient/my-patients') {
      return Promise.resolve({
        data: {
          patients: [
            {
              id: 'p1',
              first_name: 'Ana',
              last_name: 'Santos',
              relationship_to_user: 'SELF',
              profile_completed: false,
              profile_picture_url: '',
              phone_number: '09123456789',
              address: 'Barangay 1, Cebu City, Cebu',
              gender: 'FEMALE',
              date_of_birth: '1990-01-01',
            },
            {
              id: 'p2',
              first_name: 'Ben',
              last_name: 'Santos',
              relationship_to_user: 'SON',
              profile_picture_url: '',
              date_of_birth: '2018-05-01',
              gender: 'MALE',
            },
          ],
        },
      });
    }
    if (url === '/patient/medical-records') {
      return Promise.resolve({ data: { total: 0 } });
    }
    if (url === '/patient/appointments') {
      return Promise.resolve({ data: { appointments: [] } });
    }
    return Promise.resolve({ data: {} });
  });
}

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={['/patient/profile']}>
      <CustomThemeProvider>
        <PatientProfileScreen />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderedCss() {
  return [...document.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n');
}

describe('T-PAT — patient profile (spec §4.8)', () => {
  let alertSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    vi.mocked(mockedApi.put).mockReset();
    localStorage.clear();
    localStorage.setItem(
      'user',
      JSON.stringify({
        first_name: 'Ana',
        last_name: 'Santos',
        email: 'ana@example.com',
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

  it('T-PAT-09a: a failed avatar upload never calls window.alert — it shows an inline error', async () => {
    vi.mocked(mockedApi.post).mockRejectedValue(new Error('upload failed'));
    const { container } = renderProfile();
    expect(await screen.findByText('Your details')).toBeInTheDocument();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).not.toBeNull();
    fireEvent.change(input, { target: { files: [new File(['x'], 'avatar.png', { type: 'image/png' })] } });
    expect(
      await screen.findByText(/Couldn't upload your profile picture/i),
    ).toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();
    expect(mockedApi.post).toHaveBeenCalledWith(
      '/users/me/profile-picture',
      expect.any(FormData),
      expect.objectContaining({ headers: { 'Content-Type': 'multipart/form-data' } }),
    );
  });

  it('T-PAT-09b: saving the profile never calls window.alert', async () => {
    const user = userEvent.setup();
    vi.mocked(mockedApi.post).mockRejectedValue(new Error('save failed'));
    renderProfile();
    await user.click(await screen.findByRole('button', { name: /Edit Profile/ }));
    await user.click(screen.getByRole('button', { name: /Save Profile/ }));
    expect(await screen.findByText(/Failed to update profile/i)).toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('T-PAT-10: the profile page has no gradient banner and no glass panel', async () => {
    renderProfile();
    await screen.findByText('Your details');
    const css = renderedCss();
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
  });
});
