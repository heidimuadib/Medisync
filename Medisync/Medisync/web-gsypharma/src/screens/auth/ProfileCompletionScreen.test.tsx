import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UserEvent } from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { CustomThemeProvider } from '../../ThemeContext';
import ProfileCompletionScreen from './ProfileCompletionScreen';

vi.mock('../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

// The Philippine address selector fetches the public PSGC directory over
// axios directly; mock it so no real network is attempted in tests.
vi.mock('axios', () => ({
  default: { get: vi.fn() },
}));

import mockedApi from '../../api';
import mockedAxios from 'axios';

const LocationProbe = () => {
  const loc = useLocation();
  return <div data-testid="location">{loc.pathname}</div>;
};

function renderProfile() {
  return render(
    <MemoryRouter initialEntries={['/profile-completion']}>
      <CustomThemeProvider>
        <ProfileCompletionScreen />
        <LocationProbe />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

async function pickSelect(user: UserEvent, label: RegExp, option: string) {
  await user.click(screen.getByLabelText(label));
  await user.click(await screen.findByRole('option', { name: option }));
}

beforeEach(() => {
  vi.mocked(mockedApi.get).mockReset();
  vi.mocked(mockedApi.post).mockReset();
  vi.mocked(mockedAxios.get).mockReset();
  localStorage.clear();
  vi.mocked(mockedAxios.get).mockImplementation(async (url: string) => {
    if (url.includes('/cities-municipalities/') && url.includes('/barangays/')) {
      return { data: [{ code: 'B1', name: 'Lahug' }] };
    }
    if (url.includes('/provinces/') && url.includes('/cities-municipalities/')) {
      return { data: [{ code: 'C1', name: 'Cebu City' }] };
    }
    if (url.includes('/provinces/')) {
      return { data: [{ code: 'P1', name: 'Cebu' }] };
    }
    return { data: [] };
  });
});

describe('T-AUTH-07 — profile completion (spec §4.3)', () => {
  it('T-AUTH-07a: every step is labelled "Step N of 3 — …"', () => {
    renderProfile();
    expect(screen.getByText('Step 1 of 3 — Legal Name')).toBeInTheDocument();
    expect(screen.getByText('Step 2 of 3 — Contact & Identity')).toBeInTheDocument();
    expect(screen.getByText('Step 3 of 3 — Permanent Address')).toBeInTheDocument();
  });

  it('T-AUTH-07b: empty submit shows named inline errors next to the fields, not only a generic summary', async () => {
    const user = userEvent.setup();
    renderProfile();
    await user.click(screen.getByRole('button', { name: 'Complete Setup' }));
    expect(await screen.findByText('Enter your first name.')).toBeInTheDocument();
    expect(screen.getByText('Enter your last name.')).toBeInTheDocument();
    expect(screen.getByText('Select your date of birth.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^First Name/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/^Last Name/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('T-AUTH-07c: a short phone number shows a named inline error on the Phone field', async () => {
    const user = userEvent.setup();
    localStorage.setItem('user', JSON.stringify({ firstName: 'Ana', lastName: 'Reyes' }));
    renderProfile();
    await pickSelect(user, /^Month/, 'Jan');
    await pickSelect(user, /^Day/, '15');
    await pickSelect(user, /^Year/, '1990');
    await user.type(screen.getByLabelText(/^Phone/), '09123');
    await user.click(screen.getByRole('button', { name: 'Complete Setup' }));
    expect(await screen.findByText('Phone number must be exactly 11 digits.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Phone/)).toHaveAttribute('aria-invalid', 'true');
  }, 15000);

  it('T-AUTH-07d: the flow is reachable keyboard-only, in reading order', async () => {
    const user = userEvent.setup();
    renderProfile();
    const order: Array<{ label?: RegExp; button?: string }> = [
      { label: /^First Name/ },
      { label: /^Last Name/ },
      { label: /^Middle Name/ },
      { label: /^Month/ },
      { label: /^Day/ },
      { label: /^Year/ },
      { label: /^Gender/ },
      { label: /^Phone/ },
      { label: /^Province/ },
      { button: 'Complete Setup' },
    ];
    for (const step of order) {
      await user.tab();
      if (step.button) {
        expect(document.activeElement).toBe(
          screen.getByRole('button', { name: step.button }),
        );
      } else {
        expect(document.activeElement).toBe(screen.getByLabelText(step.label!));
      }
    }
  });

  it('T-AUTH-07e: no emoji as icons, no marketing side panel', () => {
    renderProfile();
    expect(document.body.textContent).not.toMatch(/✨|🔒|👩‍⚕️|⚡/);
    expect(screen.queryByText('Start Your Journey.')).not.toBeInTheDocument();
    expect(screen.queryByText('Secure Encryption')).not.toBeInTheDocument();
    expect(screen.queryByText('Verified Care')).not.toBeInTheDocument();
  });

  it('T-AUTH-07f (guard): the full flow still posts /auth/complete-profile and navigates', async () => {
    const user = userEvent.setup();
    localStorage.setItem('user', JSON.stringify({ firstName: 'Ana', lastName: 'Reyes' }));
    vi.mocked(mockedApi.post).mockResolvedValue({
      data: { user: { firstName: 'Ana', lastName: 'Reyes', profile_completed: true } },
    });
    renderProfile();
    await pickSelect(user, /^Month/, 'Jan');
    await pickSelect(user, /^Day/, '15');
    await pickSelect(user, /^Year/, '1990');
    await user.type(screen.getByLabelText(/^Phone/), '09171234567');
    await pickSelect(user, /^Province/, 'Cebu');
    await pickSelect(user, /^City \/ Municipality/, 'Cebu City');
    await pickSelect(user, /^Barangay/, 'Lahug');
    await user.click(screen.getByRole('button', { name: 'Complete Setup' }));
    expect(mockedApi.post).toHaveBeenCalledWith(
      '/auth/complete-profile',
      expect.objectContaining({
        first_name: 'Ana',
        last_name: 'Reyes',
        date_of_birth: '1990-01-15',
        phone_number: '09171234567',
        address: 'Lahug, Cebu City, Cebu',
      }),
    );
    expect(await screen.findByTestId('location')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/patient/dashboard'),
    );
  }, 15000);
});
