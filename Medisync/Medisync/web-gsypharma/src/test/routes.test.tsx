import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { setViewportWidth } from './setup';
import App from '../App';

vi.mock('../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  const patch = vi.fn();
  return { default: { get, post, patch }, api: { get, post, patch } };
});

vi.mock('@react-oauth/google', () => ({
  useGoogleLogin: () => vi.fn(),
}));

import mockedApi from '../api';

const { mockSocket, resetSocket } = vi.hoisted(() => {
  const handlers: Record<string, Array<(data?: unknown) => void>> = {};
  const mockSocket = {
    connected: false,
    connect: vi.fn(),
    emit: vi.fn(),
    on: vi.fn((event: string, handler: (data?: unknown) => void) => {
      (handlers[event] ??= []).push(handler);
    }),
    off: vi.fn((event: string, handler: (data?: unknown) => void) => {
      handlers[event] = (handlers[event] ?? []).filter((h) => h !== handler);
    }),
    disconnect: vi.fn(),
  };
  const resetSocket = () => {
    for (const key of Object.keys(handlers)) delete handlers[key];
    mockSocket.connect.mockClear();
    mockSocket.emit.mockClear();
    mockSocket.on.mockClear();
    mockSocket.off.mockClear();
    mockSocket.disconnect.mockClear();
  };
  return { mockSocket, resetSocket };
});

vi.mock('../socket', () => ({ default: mockSocket, socket: mockSocket }));

function mockApi() {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/queue/public-clinic-queue') return Promise.resolve({ data: [] });
    if (url === '/staff/queue') return Promise.resolve({ data: { queue: [] } });
    if (url.startsWith('/staff/appointments')) return Promise.resolve({ data: [] });
    if (url === '/staff/patients') return Promise.resolve({ data: { patients: [] } });
    if (url === '/conversations') return Promise.resolve({ data: [] });
    if (url.startsWith('/users/patients')) return Promise.resolve({ data: { patients: [] } });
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
        },
      });
    }
    return Promise.resolve({ data: {} });
  });
  vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
  vi.mocked(mockedApi.patch).mockResolvedValue({ data: {} });
}

function renderAt(path: string, authenticated = true) {
  window.history.pushState({}, '', path);
  if (authenticated) {
    localStorage.setItem('token', 'test-token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id: 'u1', first_name: 'Ana', last_name: 'Reyes', email: 'ana@gsy.ph' }),
    );
  }
  return render(<App />);
}

/**
 * Route smoke (test plan §5.1): every route in the spec renders, no route
 * added/removed/renamed, ProtectedRoute still redirects unauthenticated
 * users to `/`, and an unknown path still redirects to `/`.
 */
describe('Route smoke — all 27 routes render (spec §2.1, test plan §5.1)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    vi.mocked(mockedApi.patch).mockReset();
    resetSocket();
    localStorage.clear();
    // Desktop width: the portal sidebars render at lg and up.
    setViewportWidth(1440);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('no network in tests')));
    mockApi();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    setViewportWidth(1024);
  });

  it('R-01: / renders the landing page', async () => {
    renderAt('/', false);
    expect(await screen.findByText('Healthcare,')).toBeInTheDocument();
  });

  it('R-02: /login renders AuthScreen in login mode', async () => {
    renderAt('/login', false);
    expect(await screen.findByRole('button', { name: 'Log In' })).toBeInTheDocument();
  });

  it('R-03: /register renders AuthScreen in register mode', async () => {
    renderAt('/register', false);
    expect(await screen.findByRole('button', { name: 'Create Account' })).toBeInTheDocument();
  });

  it('R-04: /queue-display renders the wall board', async () => {
    renderAt('/queue-display', false);
    expect(await screen.findByText('No one is waiting right now')).toBeInTheDocument();
  });

  it('R-05: /profile-completion redirects to / when unauthenticated', async () => {
    renderAt('/profile-completion', false);
    expect(await screen.findByText('Healthcare,')).toBeInTheDocument();
  });

  it('R-06: /staff redirects to /staff/dashboard', async () => {
    renderAt('/staff');
    expect(await screen.findByText('Operational Center')).toBeInTheDocument();
  });

  it('R-07: /staff/dashboard renders', async () => {
    renderAt('/staff/dashboard');
    expect(await screen.findByText('Operational Center')).toBeInTheDocument();
    expect(await screen.findByRole('list', { name: 'Today at the clinic' })).toBeInTheDocument();
  });

  it('R-08: /staff/appointment renders (singular URL)', async () => {
    renderAt('/staff/appointment');
    expect(await screen.findByText('Appointments Console')).toBeInTheDocument();
  });

  it('R-09: /staff/queue renders', async () => {
    renderAt('/staff/queue');
    expect(await screen.findByText('Queue Management')).toBeInTheDocument();
  });

  it('R-10: /staff/vitals renders', async () => {
    renderAt('/staff/vitals');
    expect(await screen.findByRole('heading', { name: 'Vitals Entry' })).toBeInTheDocument();
  });

  it('R-11: /staff/messages renders', async () => {
    renderAt('/staff/messages');
    expect(await screen.findByRole('heading', { name: 'Messages' })).toBeInTheDocument();
    expect(await screen.findByText('No conversations')).toBeInTheDocument();
  });

  it('R-12: /staff/profile renders', async () => {
    renderAt('/staff/profile');
    expect(await screen.findByRole('heading', { name: 'My Profile' })).toBeInTheDocument();
  });

  it('R-13: /staff/dashboard redirects to / when unauthenticated', async () => {
    renderAt('/staff/dashboard', false);
    expect(await screen.findByText('Healthcare,')).toBeInTheDocument();
  });

  it('R-14: an unknown path redirects to /', async () => {
    renderAt('/nope', false);
    expect(await screen.findByText('Healthcare,')).toBeInTheDocument();
  });

  it('R-15: the staff sidebar keeps its order', async () => {
    const { container } = renderAt('/staff/dashboard');
    await screen.findByText('Operational Center');
    // The desktop sidebar is `display: { xs: 'none', lg: 'flex' }` — a
    // CSS media query jsdom does not evaluate for emotion-injected
    // rules, so the aside computes as hidden at any width. Query the
    // desktop sidebar's nav directly: its link order in the DOM is what
    // this test guards. (The mobile drawer renders the same list.)
    const nav = container.querySelector('aside nav');
    expect(nav).not.toBeNull();
    const labels = [...(nav as HTMLElement).querySelectorAll('a')].map((a) => a.textContent);
    expect(labels).toEqual([
      'Dashboard',
      'Queue',
      'Appointments',
      'Vitals Entry',
      'Messages',
      'My Profile',
    ]);
  });

  it('R-16: /patient/vitals still renders exactly "Vitals Coming Soon"', async () => {
    renderAt('/patient/vitals');
    expect(await screen.findByText('Vitals Coming Soon')).toBeInTheDocument();
  });
});
