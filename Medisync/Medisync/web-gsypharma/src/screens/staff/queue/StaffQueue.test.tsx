import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { StaffQueueDirector } from './director/StaffQueueDirector';
import { StaffQueueStats } from './UI/StaffQueueStats';
import { PatientDetailModal } from './UI/PatientDetailModal';
import type { QueueEntry } from './brain/queueTypes';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

import mockedApi from '../../../api';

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

const waitingEntry: QueueEntry = {
  id: 'q1',
  queueNumber: 12,
  status: 'WAITING',
  type: 'walk-in',
  reasonForVisit: 'Routine checkup',
  createdAt: todayIso,
  patient: { firstName: 'Juan', lastName: 'Dela Cruz', email: 'juan@example.com', phone: '09171234567', dateOfBirth: '1980-01-01', gender: 'Male', address: 'Cebu City' },
  doctor: { firstName: 'Ana', lastName: 'Reyes', specialization: 'General Physician' },
};

const arrivedEntry: QueueEntry = {
  id: 'q2',
  queueNumber: 13,
  status: 'ARRIVED',
  type: 'walk-in',
  reasonForVisit: 'Follow-up',
  createdAt: todayIso,
  patient: { firstName: 'Maria', lastName: 'Clara', email: 'maria@example.com', phone: '09171234568', dateOfBirth: '1990-02-02', gender: 'Female', address: 'Mandaue City' },
  doctor: { firstName: 'Ana', lastName: 'Reyes', specialization: 'General Physician' },
};

const servingEntry: QueueEntry = {
  id: 'q3',
  queueNumber: 11,
  status: 'SERVING',
  type: 'walk-in',
  reasonForVisit: 'Fever',
  createdAt: todayIso,
  patient: { firstName: 'Pedro', lastName: 'Santos', email: 'pedro@example.com', phone: '09171234569', dateOfBirth: '1975-03-03', gender: 'Male', address: 'Lapu-Lapu City' },
  doctor: { firstName: 'Ana', lastName: 'Reyes', specialization: 'General Physician' },
};

const doneEntry: QueueEntry = {
  id: 'q4',
  queueNumber: 10,
  status: 'DONE',
  type: 'walk-in',
  reasonForVisit: 'Checkup',
  createdAt: todayIso,
  patient: { firstName: 'Ana', lastName: 'Lim', email: 'ana@example.com', phone: '09171234570', dateOfBirth: '1988-04-04', gender: 'Female', address: 'Talisay City' },
  doctor: { firstName: 'Ana', lastName: 'Reyes', specialization: 'General Physician' },
};

// The brain reads snake_case fields from GET /staff/queue and maps them.
const queuePayload = [waitingEntry, arrivedEntry, servingEntry, doneEntry].map((e) => ({
  id: e.id,
  queue_number: e.queueNumber,
  status: e.status,
  reasonForVisit: e.reasonForVisit,
  created_at: e.createdAt,
  patient_first_name: e.patient.firstName,
  patient_last_name: e.patient.lastName,
  patient_email: e.patient.email,
  patient_phone: e.patient.phone,
  patient_dob: e.patient.dateOfBirth,
  patient_gender: e.patient.gender,
  patient_address: e.patient.address,
  doctor_first_name: e.doctor.firstName,
  doctor_last_name: e.doctor.lastName,
}));

function mockApiForQueue() {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/staff/queue') return Promise.resolve({ data: { queue: queuePayload } });
    return Promise.resolve({ data: {} });
  });
  vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
}

function renderDirector() {
  return render(
    <MemoryRouter initialEntries={['/staff/queue']}>
      <CustomThemeProvider>
        <StaffQueueDirector />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderedCss() {
  return [...document.querySelectorAll('style')]
    .map((s) => s.textContent ?? '')
    .join('\n');
}

function renderStats() {
  const onFilter = vi.fn();
  render(
    <MemoryRouter initialEntries={['/staff/queue']}>
      <CustomThemeProvider>
        <StaffQueueStats
          stats={{ total: 4, onQueue: 1, arrived: 1, nawc: 0, done: 1, cancelled: 0 }}
          onFilter={onFilter}
          activeFilter="ALL"
        />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
  return { onFilter };
}

function renderModal(entry: QueueEntry, status: string) {
  const onAction = vi.fn();
  render(
    <MemoryRouter initialEntries={['/staff/queue']}>
      <CustomThemeProvider>
        <PatientDetailModal
          open
          onClose={vi.fn()}
          entry={{ ...entry, status }}
          onAction={onAction}
          actionLoadingId={null}
        />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
  return { onAction };
}

describe('T-STF — staff queue (spec §4.16)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    resetSocket();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-STF-03a: the queue renders as a table with the same columns, in order', async () => {
    mockApiForQueue();
    renderDirector();
    const table = await screen.findByRole('table');
    const headers = within(table).getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(['No.', 'Patient', 'Doctor', 'Status', 'Actions']);
    const inTable = within(table);
    expect(inTable.getByText('Juan Dela Cruz')).toBeInTheDocument();
    expect(inTable.getByText('#12')).toBeInTheDocument();
    expect(inTable.getAllByText('Dr. Reyes').length).toBe(2);
    expect(inTable.getByText('Maria Clara')).toBeInTheDocument();
  });

  it('T-STF-03b: queue status is plain text — no glowing chip, no blur', async () => {
    mockApiForQueue();
    renderDirector();
    await screen.findByRole('table');
    const css = renderedCss();
    expect(css).not.toMatch(/backdrop-filter/);
    expect(document.body.innerHTML).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/0 0 8px/);
  });

  it('T-STF-03c: the queue stats are one plain line with real numbers', async () => {
    renderStats();
    const list = await screen.findByRole('list', { name: 'Queue figures' });
    const inList = within(list);
    expect(inList.getByText('Total today').closest('li')).toHaveTextContent('4');
    expect(inList.getByText('On queue').closest('li')).toHaveTextContent('1');
    expect(inList.getByText('Arrived').closest('li')).toHaveTextContent('1');
    expect(inList.getByText('NAWC').closest('li')).toHaveTextContent('0');
    expect(inList.getByText('Done').closest('li')).toHaveTextContent('1');
    expect(inList.getByText('Cancelled').closest('li')).toHaveTextContent('0');
    // Plain text buttons, no icon tiles, no per-stat colour: every figure
    // is navy text, or blue when it is the active filter.
    expect(list.querySelector('svg')).toBeNull();
    for (const button of inList.getAllByRole('button')) {
      expect(['rgb(15, 23, 42)', 'rgb(59, 130, 246)']).toContain(
        window.getComputedStyle(button).color,
      );
    }
  });

  it('T-STF-03d: stat figures are real buttons that still filter the queue', async () => {
    const user = userEvent.setup();
    mockApiForQueue();
    renderDirector();
    // The table defaults to the Active filter (WAITING / ARRIVED / CALLING).
    const table = await screen.findByRole('table');
    expect(within(table).queryByText('Pedro Santos')).toBeNull();
    await user.click(screen.getByRole('button', { name: /Done/ }));
    expect(await within(table).findByText('Ana Lim')).toBeInTheDocument();
  });

  it('T-STF-04a: a WAITING row offers Arrive, then Skip, then Remove — in that order', async () => {
    mockApiForQueue();
    renderDirector();
    const table = await screen.findByRole('table');
    const row = within(table).getByText('Juan Dela Cruz').closest('tr') as HTMLElement;
    const names = within(row)
      .getAllByRole('button')
      .map((b) => b.textContent?.trim() || b.getAttribute('aria-label'));
    expect(names).toEqual(['Arrive', 'Skip patient', 'Remove from queue']);
  });

  it('T-STF-04b: row actions call the same handlers with the same action strings', async () => {
    const user = userEvent.setup();
    mockApiForQueue();
    renderDirector();
    const table = await screen.findByRole('table');
    // Re-find the row before each click: each action re-renders it.
    const rowFor = () =>
      within(table).getByText('Juan Dela Cruz').closest('tr') as HTMLElement;
    await user.click(within(rowFor()).getByRole('button', { name: 'Arrive' }));
    expect(mockedApi.post).toHaveBeenCalledWith('/staff/queue/q1/mark-arrived');
    await user.click(within(rowFor()).getByRole('button', { name: 'Skip patient' }));
    expect(mockedApi.post).toHaveBeenCalledWith('/staff/queue/q1/skip');
    await user.click(within(rowFor()).getByRole('button', { name: 'Remove from queue' }));
    expect(mockedApi.post).toHaveBeenCalledWith('/staff/queue/q1/mark-no-show');
  });

  it('T-STF-04c: an ARRIVED row offers Call first, then Skip, then Remove', async () => {
    mockApiForQueue();
    renderDirector();
    const table = await screen.findByRole('table');
    const row = within(table).getByText('Maria Clara').closest('tr') as HTMLElement;
    const names = within(row)
      .getAllByRole('button')
      .map((b) => b.textContent?.trim() || b.getAttribute('aria-label'));
    expect(names).toEqual(['Call', 'Skip patient', 'Remove from queue']);
    const user = userEvent.setup();
    await user.click(within(row).getByRole('button', { name: 'Call' }));
    expect(mockedApi.post).toHaveBeenCalledWith('/staff/queue/q2/call');
  });

  it('T-STF-04d: the patient detail modal is a plain dialog with the same actions', async () => {
    const user = userEvent.setup();
    const { onAction } = renderModal(waitingEntry, 'WAITING');
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Juan Dela Cruz')).toBeInTheDocument();
    expect(within(dialog).getByText(/Queue number #12/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Mark as Arrived' }));
    expect(onAction).toHaveBeenCalledWith('q1', 'mark-arrived');
    await user.click(within(dialog).getByRole('button', { name: 'Skip' }));
    expect(onAction).toHaveBeenCalledWith('q1', 'skip');
    await user.click(within(dialog).getByRole('button', { name: 'Remove' }));
    expect(onAction).toHaveBeenCalledWith('q1', 'mark-no-show');
  });

  it('T-STF-04e: the patient detail modal has no gradient avatar and no glass', async () => {
    renderModal(waitingEntry, 'WAITING');
    await screen.findByRole('dialog');
    const css = renderedCss();
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/#8b5cf6/);
  });

  it('T-STF-04f: the control panel is plain — no radial glow, no red glowing number', async () => {
    mockApiForQueue();
    renderDirector();
    await screen.findByRole('table');
    expect(screen.getByText('Now Serving')).toBeInTheDocument();
    expect(screen.getAllByText('#11').length).toBeGreaterThan(0);
    expect(screen.getByText('Next in Line')).toBeInTheDocument();
    const css = renderedCss();
    expect(css).not.toMatch(/radial-gradient/);
    expect(css).not.toMatch(/text-shadow|textShadow/);
    expect(document.body.innerHTML).not.toMatch(/radial-gradient/);
  });
});
