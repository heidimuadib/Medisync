import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import DoctorAppointmentScreen from './DoctorAppointmentScreen';
import { ConsultationPanel } from './UI/ConsultationPanel';
import { MOCK_DOCTOR_APPOINTMENTS } from './brain/types';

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

const todayIso = new Date().toISOString().split('T')[0];
const todayDay = new Date().getDate();

function mockApi() {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/doctor/appointments') {
      return Promise.resolve({
        data: {
          appointments: [
            {
              id: '1',
              patient: {
                id: 'P001',
                firstName: 'Juan',
                lastName: 'Dela Cruz',
                dateOfBirth: '1980-05-01',
                gender: 'Male',
                phoneNumber: '09171234567',
                email: 'juan@example.com',
              },
              appointmentDate: todayIso,
              appointmentTime: '09:00 AM',
              status: 'APPROVED',
              reasonForVisit: 'Routine checkup',
              type: 'IN_PERSON',
            },
            {
              id: '2',
              patient: {
                id: 'P002',
                firstName: 'Maria',
                lastName: 'Clara',
                dateOfBirth: '1990-02-02',
                gender: 'Female',
                phoneNumber: '09181234567',
                email: 'maria@example.com',
              },
              appointmentDate: todayIso,
              appointmentTime: '10:30 AM',
              status: 'COMPLETED',
              reasonForVisit: 'Follow-up',
              type: 'VIRTUAL',
            },
          ],
        },
      });
    }
    return Promise.resolve({ data: {} });
  });
  vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
}

function renderAppointments() {
  return render(
    <MemoryRouter initialEntries={['/doctor/appointments']}>
      <CustomThemeProvider>
        <DoctorAppointmentScreen />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderedCss() {
  return [...document.querySelectorAll('style')]
    .map((s) => s.textContent ?? '')
    .join('\n');
}

describe('T-DOC — doctor appointments (spec §4.12)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    resetSocket();
    localStorage.clear();
    mockApi();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-DOC-07a: the summary is a plain list with real numbers from the mocked appointments', async () => {
    renderAppointments();
    const list = await screen.findByRole('list', { name: 'Summary' });
    expect(list).toHaveTextContent('Total schedule');
    expect(list).toHaveTextContent('2');
    expect(list).toHaveTextContent('Upcoming');
    expect(list).toHaveTextContent('1');
    expect(list).toHaveTextContent('Completed today');
    expect(list).toHaveTextContent('1');
  });

  it('T-DOC-07b: no per-stat colours, no gradient, no glass on the appointments screen', async () => {
    renderAppointments();
    await screen.findByText('Appointments');
    const css = renderedCss();
    expect(css).not.toMatch(/#8b5cf6|#6366f1/);
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
  });

  it('T-DOC-07c: the calendar renders with mocked appointments — today shows 2 appointments', async () => {
    renderAppointments();
    await screen.findByText('Appointments');
    expect(screen.getByText('2 Apts')).toBeInTheDocument();
  });

  it('T-DOC-07d: clicking today opens the daily list with both mocked patients', async () => {
    const user = userEvent.setup();
    renderAppointments();
    await screen.findByText('Appointments');
    // Wait for the mocked appointments to load into the calendar first.
    await screen.findByText('2 Apts');
    // Today's day cell holds the day number in an h6; the summary list
    // also holds the same digit, so pick the heading.
    const dayCells = screen.getAllByText(String(todayDay));
    const todayCell = dayCells.find((el) => el.tagName === 'H6');
    expect(todayCell).toBeDefined();
    await user.click(todayCell as Element);
    // The day modal is a plain MUI Modal (no dialog role); its header
    // reads "Daily schedule" when the day list is showing.
    await screen.findByText('Daily schedule');
    expect(screen.getByText('Juan Dela Cruz')).toBeInTheDocument();
    expect(screen.getByText('Maria Clara')).toBeInTheDocument();
  });

  it('T-DOC-07e: the consultation panel keeps its fields and starts a session', async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();
    const onEnd = vi.fn();
    // MOCK_DOCTOR_APPOINTMENTS[2] is an APPROVED appointment dated today.
    const apt = MOCK_DOCTOR_APPOINTMENTS[2];
    render(
      <MemoryRouter initialEntries={['/doctor/appointments']}>
        <CustomThemeProvider>
          <ConsultationPanel
            appointment={apt}
            onStart={onStart}
            onEnd={onEnd}
            isDark={false}
          />
        </CustomThemeProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Crisostomo Ibarra')).toBeInTheDocument();
    expect(screen.getByText(/11:15 AM/)).toBeInTheDocument();
    expect(screen.getByText(/29Y • Male • B\+/)).toBeInTheDocument();
    expect(screen.getByText('Persistent seasonal allergies and mild rasher.')).toBeInTheDocument();
    expect(screen.getAllByText('N/A').length).toBeGreaterThan(0);
    await user.click(
      screen.getByRole('button', { name: /Start Clinical Session/i }),
    );
    expect(onStart).toHaveBeenCalledWith('3');
    expect(
      screen.getByRole('button', { name: 'Records' }),
    ).toBeInTheDocument();
  });

  it('T-DOC-07f: the consultation panel empty state names the next step plainly', async () => {
    render(
      <MemoryRouter initialEntries={['/doctor/appointments']}>
        <CustomThemeProvider>
          <ConsultationPanel
            appointment={null}
            onStart={vi.fn()}
            onEnd={vi.fn()}
            isDark={false}
          />
        </CustomThemeProvider>
      </MemoryRouter>,
    );
    expect(
      await screen.findByText('No appointment selected'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Select an appointment from the queue to start consultation'),
    ).toBeInTheDocument();
  });
});
