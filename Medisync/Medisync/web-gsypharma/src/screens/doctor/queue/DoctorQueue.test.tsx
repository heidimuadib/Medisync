import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { DoctorQueueDirector } from './director/DoctorQueueDirector';
import { DoctorQueueNowServing } from './UI/DoctorQueueNowServing';
import type { DoctorQueueEntry } from './brain/doctorQueueTypes';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

import mockedApi from '../../../api';

// Socket stub with a handler registry (same shape as PatientQueueScreen.test).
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

vi.mock('../../../socket', () => ({ default: mockSocket, socket: mockSocket }));

const todayIso = new Date().toISOString();

const servingEntry: DoctorQueueEntry = {
  id: 'q1',
  patient_id: 'p1',
  queue_number: 'A-12',
  queue_type: 'walk-in',
  patient_name: 'Juan Dela Cruz',
  status: 'SERVING',
  reason_for_visit: 'Routine checkup',
  check_in_time: todayIso,
  consultation_start_time: todayIso,
  patient: { dateOfBirth: '1980-01-01', gender: 'Male' },
};

const waitingEntry: DoctorQueueEntry = {
  id: 'q2',
  patient_id: 'p2',
  queue_number: 'A-13',
  queue_type: 'scheduled',
  patient_name: 'Maria Clara',
  status: 'WAITING',
  reason_for_visit: 'Follow-up',
  check_in_time: todayIso,
  patient: { dateOfBirth: '1990-02-02', gender: 'Female' },
};

const waitingEntry2: DoctorQueueEntry = {
  id: 'q3',
  patient_id: 'p3',
  queue_number: 'A-14',
  queue_type: 'walk-in',
  patient_name: 'Pedro Santos',
  status: 'WAITING',
  reason_for_visit: 'Fever',
  check_in_time: todayIso,
  patient: {},
};

const doneEntry: DoctorQueueEntry = {
  id: 'q4',
  patient_id: 'p4',
  queue_number: 'A-11',
  queue_type: 'walk-in',
  patient_name: 'Ana Lim',
  status: 'DONE',
  reason_for_visit: 'Checkup',
  check_in_time: todayIso,
  patient: {},
};

const queuePayload = [servingEntry, waitingEntry, waitingEntry2, doneEntry];

function mockApiFor(queue: unknown, mode: 'live' | 'never' | 'error404' = 'live') {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/queue/doctor/d1') {
      if (mode === 'never') return new Promise(() => {});
      if (mode === 'error404') {
        return Promise.reject({ response: { status: 404 } });
      }
      return Promise.resolve({ data: queue });
    }
    if (url === '/doctor/patients/p1/vitals') {
      return Promise.resolve({
        data: {
          vitals: [
            {
              id: 'v1',
              systolic_bp: 120,
              diastolic_bp: 80,
              heart_rate_bpm: 72,
              respiratory_rate_bpm: 16,
              temperature_c: 36.6,
              oxygen_saturation_pct: 98,
              weight_kg: 70,
              height_cm: 170,
              recorded_at: todayIso,
              notes: 'Stable',
            },
          ],
        },
      });
    }
    return Promise.resolve({ data: {} });
  });
  vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
}

function renderDirector() {
  return render(
    <MemoryRouter initialEntries={['/doctor/queue']}>
      <CustomThemeProvider>
        <DoctorQueueDirector />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderTicket(props: Partial<React.ComponentProps<typeof DoctorQueueNowServing>> = {}) {
  const onStartServing = vi.fn();
  const onMarkDone = vi.fn();
  const onViewVitals = vi.fn();
  const onRetry = vi.fn();
  render(
    <MemoryRouter initialEntries={['/doctor/queue']}>
      <CustomThemeProvider>
        <DoctorQueueNowServing
          entries={[]}
          fetchState="ready"
          onRetry={onRetry}
          isActionLoading={false}
          onStartServing={onStartServing}
          onMarkDone={onMarkDone}
          onViewVitals={onViewVitals}
          {...props}
        />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
  return { onStartServing, onMarkDone, onViewVitals, onRetry };
}

describe('T-DOC — doctor queue (spec §4.11)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    resetSocket();
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify({ doctor_id: 'd1', id: 'd1' }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-DOC-03a: queue metrics are a plain list with real numbers from the mocked queue', async () => {
    mockApiFor(queuePayload);
    renderDirector();
    const list = await screen.findByRole('list', { name: 'Queue figures' });
    const inList = within(list);
    expect(inList.getByText('All').closest('li')).toHaveTextContent('4');
    expect(inList.getByText('Active').closest('li')).toHaveTextContent('2');
    expect(inList.getByText('Serving').closest('li')).toHaveTextContent('1');
    expect(inList.getByText('Done').closest('li')).toHaveTextContent('1');
  });

  it('T-DOC-03b: no invented room or numbers — "Room 204" is gone and only mocked queue numbers render', async () => {
    mockApiFor(queuePayload);
    renderDirector();
    // The name renders in both the ticket and the table.
    expect((await screen.findAllByText('Juan Dela Cruz')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Room 204')).toBeNull();
    expect(screen.queryByText('General Clinical Suite')).toBeNull();
    for (const n of ['A-12', 'A-13', 'A-14', 'A-11']) {
      expect(screen.getAllByText(n).length).toBeGreaterThan(0);
    }
  });

  it('T-DOC-03c: the queue list is a table with patient, number, and status as plain text', async () => {
    mockApiFor(queuePayload);
    renderDirector();
    const table = await screen.findByRole('table');
    const inTable = within(table);
    expect(inTable.getByText('Maria Clara')).toBeInTheDocument();
    expect(inTable.getByText('A-13')).toBeInTheDocument();
    expect(inTable.getAllByText('WAITING').length).toBeGreaterThan(0);
    expect(inTable.getByText('Pedro Santos')).toBeInTheDocument();
    expect(inTable.getByText('A-14')).toBeInTheDocument();
  });

  it('T-DOC-03d: the director loading state reads "Checking the live queue…"', async () => {
    mockApiFor(queuePayload, 'never');
    renderDirector();
    expect(
      await screen.findByText('Checking the live queue…'),
    ).toBeInTheDocument();
  });

  it('T-DOC-03e: the director error state names the problem and offers a retry that reloads', async () => {
    const user = userEvent.setup();
    mockApiFor(queuePayload, 'error404');
    renderDirector();
    expect(
      await screen.findByText(/Doctor profile not found/),
    ).toBeInTheDocument();
    // Second call succeeds — retry must actually reload.
    vi.mocked(mockedApi.get).mockImplementation((url: string) => {
      if (url === '/queue/doctor/d1') {
        return Promise.resolve({ data: queuePayload });
      }
      return Promise.resolve({ data: {} });
    });
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect((await screen.findAllByText('Juan Dela Cruz')).length).toBeGreaterThan(0);
  });

  it('T-DOC-03f: Now Serving ticket loading state', async () => {
    renderTicket({ entries: [], fetchState: 'loading' });
    expect(
      await screen.findByText('Checking the live queue…'),
    ).toBeInTheDocument();
  });

  it('T-DOC-03g: Now Serving ticket live state shows the mocked numbers verbatim', async () => {
    renderTicket({ entries: queuePayload, fetchState: 'ready' });
    expect(await screen.findByText('Now Serving')).toBeInTheDocument();
    expect(screen.getByText('A-12')).toBeInTheDocument();
    expect(screen.getByText('Juan Dela Cruz')).toBeInTheDocument();
    expect(screen.getByText('Next')).toBeInTheDocument();
    expect(screen.getByText('A-13')).toBeInTheDocument();
    expect(screen.getByText('Maria Clara')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'End Consultation' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Vitals' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Records' })).toBeInTheDocument();
  });

  it('T-DOC-03h: Now Serving ticket empty state shows no queue number', async () => {
    renderTicket({ entries: [], fetchState: 'ready' });
    expect(
      await screen.findByText('No one is waiting right now'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check again' })).toBeInTheDocument();
    expect(screen.queryByText('A-12')).toBeNull();
  });

  it('T-DOC-03i: Now Serving ticket error state names the cause and offers a retry', async () => {
    const user = userEvent.setup();
    const { onRetry } = renderTicket({ entries: [], fetchState: 'error' });
    expect(
      await screen.findByText(/Couldn't load the live queue/),
    ).toBeInTheDocument();
    expect(screen.queryByText('A-12')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('T-DOC-03j: ticket actions call the existing handlers with the serving entry', async () => {
    const user = userEvent.setup();
    const { onMarkDone, onViewVitals } = renderTicket({
      entries: queuePayload,
      fetchState: 'ready',
    });
    await screen.findByText('A-12');
    await user.click(screen.getByRole('button', { name: 'End Consultation' }));
    expect(onMarkDone).toHaveBeenCalledWith('q1');
    await user.click(screen.getByRole('button', { name: 'Vitals' }));
    expect(onViewVitals).toHaveBeenCalledWith('p1');
  });

  it('T-DOC-03k: with no one serving, the ticket offers to start the next patient', async () => {
    const user = userEvent.setup();
    const { onStartServing } = renderTicket({
      entries: [waitingEntry, waitingEntry2],
      fetchState: 'ready',
    });
    expect(
      await screen.findByText('No one is being served right now'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start A-13' }));
    expect(onStartServing).toHaveBeenCalledWith('q2');
  });

  it('T-DOC-03l: vitals modal keeps its fields', async () => {
    const user = userEvent.setup();
    mockApiFor(queuePayload);
    renderDirector();
    await user.click(
      await screen.findByRole('button', { name: 'Vitals' }),
    );
    expect(await screen.findByText('Blood Pressure')).toBeInTheDocument();
    expect(screen.getByText('Heart Rate')).toBeInTheDocument();
    expect(screen.getByText('Temperature')).toBeInTheDocument();
    expect(screen.getByText('SpO₂')).toBeInTheDocument();
    expect(screen.getByText('120/80')).toBeInTheDocument();
    expect(screen.getByText('24.2')).toBeInTheDocument();
    expect(screen.getByText('Stable')).toBeInTheDocument();
  });

  it('T-DOC-03m: selecting a queue row opens the patient dialog with its actions', async () => {
    const user = userEvent.setup();
    mockApiFor(queuePayload);
    renderDirector();
    const table = await screen.findByRole('table');
    await user.click(within(table).getByText('Maria Clara'));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Maria Clara');
    expect(
      screen.getByRole('button', { name: 'Start Serving' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Open Profile' }),
    ).toBeInTheDocument();
    // Close it again with the dialog close button.
    const close = dialog.querySelector('button');
    expect(close).not.toBeNull();
    fireEvent.click(close as Element);
  });
});
