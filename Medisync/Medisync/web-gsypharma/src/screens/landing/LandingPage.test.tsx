import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { CustomThemeProvider } from '../../ThemeContext';
import { LandingPage } from './LandingPage';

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

// Mocked queue payload, shaped exactly like the real endpoint returns it:
// an array of queue items (see QueueDisplayPage.tsx), numbers verbatim.
const liveQueue = [
  { id: 'q1', queueNumber: 'A-12', patientName: 'Ana Santos', doctorName: 'Dr. Reyes', status: 'SERVING' },
  { id: 'q2', queueNumber: 'A-13', patientName: 'Ben Cruz', doctorName: 'Dr. Santos', status: 'WAITING' },
  { id: 'q3', queueNumber: 'A-14', patientName: 'Cia Lim', doctorName: 'Dr. Lim', status: 'WAITING' },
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

describe('T-LAN — landing page + AuthModal (spec §4.1, §5)', () => {
  it('T-LAN-01: exactly one primary hero CTA ("Register as Patient")', () => {
    renderLanding();
    expect(screen.getByRole('button', { name: 'Register as Patient' })).toBeInTheDocument();
    // The hero Sign In is a quiet link, not a second large button:
    // only the navbar keeps a Sign In button.
    expect(screen.getAllByRole('button', { name: 'Sign In' })).toHaveLength(1);
    // The hero region holds exactly two buttons: the one primary CTA and
    // the quiet "Sign In" text link (a button that opens the modal, not
    // a second large CTA). The APK download is a real link, not a button.
    const hero = screen.getByTestId('hero');
    const heroButtons = within(hero).getAllByRole('button');
    expect(heroButtons.map((b) => b.textContent)).toEqual(['Register as Patient', 'Sign In']);
    // The APK download stays a real link, not a button.
    expect(within(hero).getByRole('link', { name: /Download App/ })).toHaveAttribute(
      'href',
      'https://github.com/heidimuadib/GSY-Pharma---APP/releases/latest/download/GSY.Pharma.apk',
    );
  });

  it('T-LAN-02: no removed claims anywhere on the page or in the modal', async () => {
    const user = userEvent.setup();
    renderLanding();
    await screen.findByText('A-12');
    expect(document.body.textContent).not.toMatch(
      /Bank-Grade|thousands of patients|Fully Cleared|End-to-End Encryption/,
    );
    await user.click(screen.getByRole('button', { name: 'Register as Patient' }));
    await screen.findByRole('dialog');
    expect(document.body.textContent).not.toMatch(
      /Bank-Grade|thousands of patients|Fully Cleared|End-to-End Encryption/,
    );
  });

  it('T-LAN-03: no fake dashboard, skeleton, fake avatars, or invented queue status', async () => {
    renderLanding();
    await screen.findByText('A-12');
    expect(screen.queryByText('Fully Cleared')).not.toBeInTheDocument();
    expect(screen.queryByText('Queue Status')).not.toBeInTheDocument();
    expect(screen.queryByText('Book Instantly')).not.toBeInTheDocument();
    expect(screen.queryByText('Connect Now')).not.toBeInTheDocument();
    expect(document.querySelector('.MuiSkeleton-root')).toBeNull();
  });

  it('T-LAN-04: ticket shows "Checking the live queue…" first, before any fetch resolves', () => {
    vi.mocked(mockedApi.get).mockImplementation(() => new Promise(() => {}));
    renderLanding();
    expect(screen.getByText('Checking the live queue…')).toBeInTheDocument();
  });

  it('T-LAN-05: ticket live — mocked values render verbatim', async () => {
    renderLanding();
    expect(await screen.findByText('A-12')).toBeInTheDocument();
    expect(screen.getByText('A-13')).toBeInTheDocument();
    expect(screen.getByText('A-14')).toBeInTheDocument();
    expect(screen.getByText(/Dr\. Reyes/)).toBeInTheDocument();
    expect(screen.getByText('Now Serving')).toBeInTheDocument();
    expect(screen.getByText('Next')).toBeInTheDocument();
  });

  it('T-LAN-06: ticket empty — "No one is waiting right now" + "Check again", no number', async () => {
    vi.mocked(mockedApi.get).mockResolvedValue({ data: [] });
    renderLanding();
    expect(await screen.findByText('No one is waiting right now')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check again' })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/A-\d+/);
  });

  it('T-LAN-07: ticket error — named error + "Try again", no number, no invented status', async () => {
    vi.mocked(mockedApi.get).mockRejectedValue(new Error('Network Error'));
    renderLanding();
    expect(await screen.findByText(/Couldn't load the live queue/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/A-\d+/);
    expect(screen.queryByText('Fully Cleared')).not.toBeInTheDocument();
  });

  it('T-LAN-08: no queue number renders that was not in the mocked response', async () => {
    renderLanding();
    await screen.findByText('A-12');
    const text = document.body.textContent ?? '';
    const numbers = text.match(/[A-Z]-\d+/g) ?? [];
    expect(numbers.sort()).toEqual(['A-12', 'A-13', 'A-14']);
  });

  it('T-LAN-09: "Forgot Password?" is gone — no dead reset button (no reset flow exists in the frontend)', async () => {
    const user = userEvent.setup();
    renderLanding();
    await user.click(screen.getAllByRole('button', { name: 'Sign In' })[0]);
    await screen.findByRole('dialog');
    expect(screen.queryByText('Forgot Password?')).not.toBeInTheDocument();
  });

  it('T-LAN-10: AuthModal inputs have real labels; icon buttons have accessible names', async () => {
    const user = userEvent.setup();
    renderLanding();
    await user.click(screen.getAllByRole('button', { name: 'Sign In' })[0]);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText(/Email Address/)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^Password/)).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: /show password|hide password/i }),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /close/i })).toBeInTheDocument();
  });

  it('T-LAN-11: failed sign-in shows a named error and keeps the email', async () => {
    const user = userEvent.setup();
    vi.mocked(mockedApi.post).mockRejectedValue({ response: { status: 401, data: {} } });
    renderLanding();
    await user.click(screen.getAllByRole('button', { name: 'Sign In' })[0]);
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Email Address/), 'ana@example.com');
    await user.type(within(dialog).getByLabelText(/^Password/), 'wrong-password');
    await user.click(within(dialog).getByRole('button', { name: 'Sign In' }));
    expect(await within(dialog).findByText(/Incorrect email or password/)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Email Address/)).toHaveValue('ana@example.com');
  });

  it('T-LAN-12: no buzzwords in landing copy', async () => {
    renderLanding();
    await screen.findByText('A-12');
    expect(document.body.textContent).not.toMatch(
      /effortlessly|seamlessly|redefined|the future of healthcare/i,
    );
  });

  it('T-LAN-13: every in-page anchor resolves; the queue ticket is reachable at #queue', async () => {
    renderLanding();
    await screen.findByText('A-12');
    const anchors = Array.from(document.querySelectorAll('a[href^="#"]'));
    expect(anchors.length).toBeGreaterThan(0);
    for (const a of anchors) {
      const id = a.getAttribute('href')!.slice(1);
      expect(document.getElementById(id)).not.toBeNull();
    }
    expect(document.getElementById('queue')).not.toBeNull();
  });
});
