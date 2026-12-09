import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { PatientDashboardDirector } from './director/PatientDashboardDirector';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

import mockedApi from '../../../api';

// Mocked queue payload for the shared ticket, shaped exactly like
// GET /queue/public-clinic-queue returns it (see QueueTicket.tsx).
const liveQueue = [
  { id: 'q1', queueNumber: 'A-12', patientName: 'Ana Santos', doctorName: 'Dr. Reyes', status: 'SERVING' },
  { id: 'q2', queueNumber: 'A-13', patientName: 'Ben Cruz', doctorName: 'Dr. Santos', status: 'WAITING' },
  { id: 'q3', queueNumber: 'A-14', patientName: 'Cia Lim', doctorName: 'Dr. Lim', status: 'WAITING' },
];

const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString();

function mockApiFor(publicQueue: unknown) {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/queue/public-clinic-queue') {
      return publicQueue instanceof Error
        ? Promise.reject(publicQueue)
        : Promise.resolve({ data: publicQueue });
    }
    if (url === '/queue/patient/status') {
      return Promise.resolve({ data: { joined: false } });
    }
    if (url === '/patient/appointments') {
      return Promise.resolve({
        data: {
          appointments: [
            {
              id: 'a1',
              appointmentDate: nextWeek,
              doctor_first_name: 'Maria',
              doctor_last_name: 'Reyes',
              doctor: { specialization: 'General Physician' },
              status: 'APPROVED',
            },
          ],
        },
      });
    }
    return Promise.resolve({ data: {} });
  });
}

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/patient/dashboard']}>
      <CustomThemeProvider>
        <PatientDashboardDirector />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

describe('T-PAT — patient dashboard (spec §4.5)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    localStorage.clear();
    localStorage.setItem(
      'user',
      JSON.stringify({ firstName: 'Ana', lastName: 'Santos' }),
    );
    mockApiFor(liveQueue);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-PAT-01: the greeting is one plain line, not a hero block', async () => {
    renderDashboard();
    const greeting = await screen.findByText(/Good (morning|afternoon|evening), Ana/);
    // A plain line: a <p>, not a hero heading (h1–h3 with heavy display type).
    expect(greeting.tagName).toBe('P');
  });

  it('T-PAT-01b: the next appointment is a plain list row, not a card with a status pill', async () => {
    renderDashboard();
    expect(await screen.findByText(/Dr\. Maria Reyes/)).toBeInTheDocument();
    expect(screen.queryByText('APPROVED')).toBeNull();
  });

  it('T-PAT-02: HealthTipsCard is gone — no generic tip text renders anywhere', async () => {
    renderDashboard();
    // Wait for the dashboard to settle so a slow carousel could have shown.
    await screen.findByText(/Good (morning|afternoon|evening), Ana/);
    expect(screen.queryByText('Health Tips')).toBeNull();
    expect(screen.queryByText(/8 glasses of water/)).toBeNull();
    expect(screen.queryByText(/7-9 hours of sleep/)).toBeNull();
    expect(screen.queryByText(/30 minutes of moderate exercise/)).toBeNull();
  });

  it('T-PAT-03a: dashboard queue panel shows the ticket loading state first', async () => {
    vi.mocked(mockedApi.get).mockImplementation((url: string) => {
      if (url === '/queue/public-clinic-queue') {
        return new Promise(() => {}); // never resolves
      }
      if (url === '/queue/patient/status') {
        return Promise.resolve({ data: { joined: false } });
      }
      return Promise.resolve({ data: { appointments: [] } });
    });
    renderDashboard();
    expect(
      await screen.findByText('Checking the live queue…'),
    ).toBeInTheDocument();
  });

  it('T-PAT-03b: dashboard queue panel shows the live ticket from the mocked endpoint', async () => {
    renderDashboard();
    expect(await screen.findByText('A-12')).toBeInTheDocument();
    expect(screen.getByText('Now Serving')).toBeInTheDocument();
    expect(screen.getByText('A-13')).toBeInTheDocument();
  });

  it('T-PAT-03c: dashboard queue panel shows the ticket empty state', async () => {
    mockApiFor([]);
    renderDashboard();
    expect(await screen.findByText('No one is waiting right now')).toBeInTheDocument();
    expect(screen.queryByText('A-12')).toBeNull();
  });

  it('T-PAT-03d: dashboard queue panel shows the ticket error state', async () => {
    mockApiFor(new Error('backend down'));
    renderDashboard();
    expect(
      await screen.findByText(/Couldn't load the live queue/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
