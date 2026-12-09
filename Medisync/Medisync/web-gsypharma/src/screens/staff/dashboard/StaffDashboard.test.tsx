import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { StaffDashboardDirector } from './director/StaffDashboardDirector';
import { LiveQueuePanel } from './UI/LiveQueuePanel';
import type { Patient } from './brain/useStaffDashboardState';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  const patch = vi.fn();
  return { default: { get, post, patch }, api: { get, post, patch } };
});

import mockedApi from '../../../api';

const todayIso = new Date().toISOString();

function mockApiForDashboard() {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/staff/queue') {
      return Promise.resolve({
        data: [
          { id: 'q1', patient_first_name: 'Juan', patient_last_name: 'Dela Cruz', queue_number: 'A-12', status: 'SERVING' },
          { id: 'q2', patient_first_name: 'Maria', patient_last_name: 'Clara', queue_number: 'A-13', status: 'WAITING' },
          { id: 'q3', patient_first_name: 'Pedro', patient_last_name: 'Santos', queue_number: 'A-14', status: 'WAITING' },
          { id: 'q4', patient_first_name: 'Ana', patient_last_name: 'Lim', queue_number: 'A-11', status: 'DONE' },
        ],
      });
    }
    if (url.startsWith('/staff/appointments')) {
      return Promise.resolve({
        data: [
          { id: 'a1', primary_user_first_name: 'Juan', primary_user_last_name: 'Dela Cruz', appointment_date: todayIso, status: 'PENDING', doctor_last_name: 'Reyes' },
        ],
      });
    }
    return Promise.resolve({ data: [] });
  });
  vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
  vi.mocked(mockedApi.patch).mockResolvedValue({ data: {} });
}

function renderDirector() {
  return render(
    <MemoryRouter initialEntries={['/staff/dashboard']}>
      <CustomThemeProvider>
        <StaffDashboardDirector />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderedCss() {
  return [...document.querySelectorAll('style')]
    .map((s) => s.textContent ?? '')
    .join('\n');
}

const queuePatients: Patient[] = [
  { id: 'q1', name: 'Juan Dela Cruz', ticketNumber: 'A-12', status: 'SERVING' },
  { id: 'q2', name: 'Maria Clara', ticketNumber: 'A-13', status: 'WAITING' },
  { id: 'q3', name: 'Pedro Santos', ticketNumber: 'A-14', status: 'WAITING' },
];

function renderPanel(props: Partial<React.ComponentProps<typeof LiveQueuePanel>> = {}) {
  const onCallNext = vi.fn();
  const onRetry = vi.fn();
  render(
    <MemoryRouter initialEntries={['/staff/dashboard']}>
      <CustomThemeProvider>
        <LiveQueuePanel
          queue={queuePatients}
          fetchState="ready"
          onCallNext={onCallNext}
          onRetry={onRetry}
          {...props}
        />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
  return { onCallNext, onRetry };
}

describe('T-STF — staff dashboard (spec §4.15)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    vi.mocked(mockedApi.patch).mockReset();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-STF-01a: the 5 metric cards are gone — today figures are one plain list', async () => {
    mockApiForDashboard();
    renderDirector();
    const list = await screen.findByRole('list', { name: 'Today at the clinic' });
    const inList = within(list);
    expect(inList.getByText('Total queue').closest('li')).toHaveTextContent('4');
    expect(inList.getByText('Waiting').closest('li')).toHaveTextContent('2');
    expect(inList.getByText('Serving').closest('li')).toHaveTextContent('1');
    expect(inList.getByText('Completed').closest('li')).toHaveTextContent('1');
    expect(inList.getByText('Appointments').closest('li')).toHaveTextContent('1');
    // No sub-caption repeating the label, no coloured stat cards.
    expect(screen.queryByText('Today')).toBeNull();
    expect(screen.queryByText('Patients')).toBeNull();
    expect(screen.queryByText('Clinical')).toBeNull();
    expect(screen.queryByText('Sessions')).toBeNull();
    expect(screen.queryByText('Scheduled')).toBeNull();
  });

  it('T-STF-01b: no pink or indigo stat colours anywhere on the dashboard', async () => {
    mockApiForDashboard();
    renderDirector();
    await screen.findByRole('list', { name: 'Today at the clinic' });
    const css = renderedCss();
    expect(css).not.toMatch(/#ec4899|#6366f1/);
    expect(document.body.innerHTML).not.toMatch(/#ec4899|#6366f1/);
  });

  it('T-STF-01c: the dashboard has no gradient, glass, or glow', async () => {
    mockApiForDashboard();
    renderDirector();
    await screen.findByRole('list', { name: 'Today at the clinic' });
    const css = renderedCss();
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
    expect(document.body.innerHTML).not.toMatch(/linear-gradient|radial-gradient/);
  });

  it('T-STF-01d: the activity feed is a plain list with timestamps, no pulse', async () => {
    mockApiForDashboard();
    renderDirector();
    const list = await screen.findByRole('list', { name: 'Clinic activity' });
    expect(within(list).getByText(/being served/)).toBeInTheDocument();
    expect(renderedCss()).not.toMatch(/@keyframes pulse/);
    expect(renderedCss()).not.toMatch(/animation: 'pulse/);
  });

  it('T-STF-02a: live-queue panel loading state reads "Checking the live queue…"', async () => {
    renderPanel({ queue: [], fetchState: 'loading' });
    expect(await screen.findByText('Checking the live queue…')).toBeInTheDocument();
  });

  it('T-STF-02b: live-queue panel live state shows the mocked numbers verbatim', async () => {
    renderPanel();
    expect(await screen.findByText('Now Serving')).toBeInTheDocument();
    expect(screen.getByText('A-12')).toBeInTheDocument();
    expect(screen.getByText('Juan Dela Cruz')).toBeInTheDocument();
    expect(screen.getByText('Next')).toBeInTheDocument();
    expect(screen.getByText('A-13')).toBeInTheDocument();
    expect(screen.getByText('Maria Clara')).toBeInTheDocument();
  });

  it('T-STF-02c: live-queue panel empty state shows no queue number', async () => {
    renderPanel({ queue: [], fetchState: 'ready' });
    expect(await screen.findByText('No one is waiting right now')).toBeInTheDocument();
    expect(screen.queryByText('A-12')).toBeNull();
  });

  it('T-STF-02d: live-queue panel error state names the cause and offers a retry', async () => {
    const { onRetry } = renderPanel({ queue: [], fetchState: 'error' });
    expect(await screen.findByText(/Couldn't load the live queue/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('T-STF-02e: the panel never invents a wait time', async () => {
    renderPanel();
    await screen.findByText('Now Serving');
    expect(screen.queryByText(/TBD/)).toBeNull();
    expect(screen.queryByText(/Wait:/)).toBeNull();
  });

  it('T-STF-02f: "Call next" calls the existing handler', async () => {
    const { onCallNext } = renderPanel();
    fireEvent.click(await screen.findByRole('button', { name: 'Call next' }));
    expect(onCallNext).toHaveBeenCalledTimes(1);
  });
});
