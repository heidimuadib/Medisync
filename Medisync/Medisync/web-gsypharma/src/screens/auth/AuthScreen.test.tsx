import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { CustomThemeProvider } from '../../ThemeContext';
import { AuthScreen } from './AuthScreen';
import { LandingPage } from '../landing/LandingPage';

const mockGoogleLogin = vi.fn();
const mockUseGoogleLogin = vi.fn(() => mockGoogleLogin);

vi.mock('../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

vi.mock('@react-oauth/google', () => ({
  useGoogleLogin: (...args: unknown[]) => mockUseGoogleLogin(...args),
}));

import mockedApi from '../../api';

// Same queue payload shape as the landing tests (array of queue items).
const liveQueue = [
  { id: 'q1', queueNumber: 'A-12', patientName: 'Ana Santos', doctorName: 'Dr. Reyes', status: 'SERVING' },
  { id: 'q2', queueNumber: 'A-13', patientName: 'Ben Cruz', doctorName: 'Dr. Reyes', status: 'WAITING' },
];

const LocationProbe = () => {
  const loc = useLocation();
  return (
    <div data-testid="location">
      {loc.pathname}
      {loc.search}
    </div>
  );
};

function renderAuth(mode: 'login' | 'register' = 'login') {
  return render(
    <MemoryRouter initialEntries={[mode === 'login' ? '/login' : '/register']}>
      <CustomThemeProvider>
        <AuthScreen initialMode={mode} />
        <LocationProbe />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <CustomThemeProvider>
        <LandingPage />
        <LocationProbe />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(mockedApi.get).mockReset();
  vi.mocked(mockedApi.post).mockReset();
  mockGoogleLogin.mockReset();
  mockUseGoogleLogin.mockClear();
  localStorage.clear();
  vi.mocked(mockedApi.get).mockResolvedValue({ data: liveQueue });
});

describe('T-AUTH — /login, /register, AuthModal (spec §4.2)', () => {
  it('T-AUTH-01: no "Welcome back" on either auth screen', () => {
    const { unmount } = renderAuth('login');
    expect(screen.queryByText(/Welcome back/)).not.toBeInTheDocument();
    unmount();
    renderAuth('register');
    expect(screen.queryByText(/Welcome back/)).not.toBeInTheDocument();
  });

  it('T-AUTH-02: every field has a real label; no placeholder stands in as the label', () => {
    const { unmount } = renderAuth('login');
    expect(screen.getByLabelText(/Email/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/)).not.toHaveAttribute('placeholder');
    expect(screen.getByLabelText(/^Password/)).not.toHaveAttribute('placeholder');
    unmount();

    renderAuth('register');
    expect(screen.getByLabelText(/Full Name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/)).not.toHaveAttribute('placeholder');
  });

  it('T-AUTH-03: failed login (401, no server message) shows a named error and keeps the email', async () => {
    const user = userEvent.setup();
    vi.mocked(mockedApi.post).mockRejectedValue({ response: { status: 401, data: {} } });
    renderAuth('login');
    await user.type(screen.getByLabelText(/Email/), 'ana@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Log In' }));
    expect(await screen.findByText(/Incorrect email or password/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/)).toHaveValue('ana@example.com');
  });

  it('T-AUTH-04: never the generic "Something went wrong. Please try again."', async () => {
    const user = userEvent.setup();
    vi.mocked(mockedApi.post).mockRejectedValue({ response: { status: 500, data: {} } });
    renderAuth('login');
    await user.type(screen.getByLabelText(/Email/), 'ana@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'password123');
    await user.click(screen.getByRole('button', { name: 'Log In' }));
    await screen.findByRole('alert');
    expect(screen.queryByText('Something went wrong. Please try again.')).not.toBeInTheDocument();
    expect(screen.getByText(/couldn't sign you in/i)).toBeInTheDocument();
  });

  it('T-AUTH-05: register steps Email → verification code → password, labelled "Step N of 3"', async () => {
    // NOTE: the multi-step register flow lives in the landing AuthModal, not
    // in AuthScreen (whose register is a single form posting /auth/register).
    // This test covers the flow where it actually exists.
    const user = userEvent.setup();
    vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
    renderLanding();
    await user.click(screen.getByRole('button', { name: 'Register as Patient' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Step 1 of 3 — Email')).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Email Address/)).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/Email Address/), 'ana@example.com');
    await user.click(within(dialog).getByRole('button', { name: 'Continue' }));
    expect(await within(dialog).findByText('Step 2 of 3 — Verification code')).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Verification Code/)).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/Verification Code/), '123456');
    await user.click(within(dialog).getByRole('button', { name: 'Verify Code' }));
    expect(await within(dialog).findByText('Step 3 of 3 — Password')).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^New Password/)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^Confirm Password/)).toBeInTheDocument();
  });

  it('T-AUTH-06: register copy contains no "thousands of patients"', async () => {
    const user = userEvent.setup();
    renderLanding();
    await user.click(screen.getByRole('button', { name: 'Register as Patient' }));
    await screen.findByRole('dialog');
    expect(screen.queryByText(/thousands of patients/)).not.toBeInTheDocument();
  });

  it('T-AUTH-08 (guard): Google sign-in still renders in the modal and calls the existing flow', async () => {
    const user = userEvent.setup();
    renderLanding();
    await user.click(screen.getAllByRole('button', { name: 'Sign In' })[0]);
    const dialog = await screen.findByRole('dialog');
    const googleButton = within(dialog).getByRole('button', { name: 'Sign in with Google' });
    await user.click(googleButton);
    expect(mockGoogleLogin).toHaveBeenCalled();
  });

  it('AuthScreen register (guard): single-form register still posts /auth/register and reports success', async () => {
    const user = userEvent.setup();
    vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
    renderAuth('register');
    await user.type(screen.getByLabelText(/Full Name/), 'Ana Santos');
    await user.type(screen.getByLabelText(/Email/), 'ana@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'password123');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(await screen.findByText(/Registration successful/)).toBeInTheDocument();
    expect(mockedApi.post).toHaveBeenCalledWith('/auth/register', {
      name: 'Ana Santos',
      email: 'ana@example.com',
      password: 'password123',
    });
  });
});
