import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { PatientQueueScreen } from './PatientQueueScreen';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

import mockedApi from '../../../api';

// Socket stub with a handler registry (same shape as QueueDisplayPage.test).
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

const doctorsPayload = {
  doctors: [
    {
      userId: 'u1',
      id: 'd1',
      firstName: 'Maria',
      lastName: 'Reyes',
      specialization: 'General Physician',
      isAvailable: true,
      waitingCount: 2,
      roomNumber: '3',
    },
  ],
};

// The patient starts OUT of the queue; tests flip `joined` to simulate
// the state after a successful join (the screen re-fetches status).
let joined = false;

function mockApi() {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/patient/doctors') {
      return Promise.resolve({ data: doctorsPayload });
    }
    if (url === '/queue/patient/status') {
      return joined
        ? Promise.resolve({
            data: {
              joined: true,
              status: 'WAITING',
              queueNumber: '5',
              peopleAhead: 1,
              etaMinutes: 10,
              nowServing: '4',
              id: 'q1',
              patientId: 'p1',
              doctorUserId: 'u1',
            },
          })
        : Promise.resolve({ data: { joined: false } });
    }
    if (url === '/queue/doctor/u1/queue-for-patients') {
      return Promise.resolve({ data: { nowServing: '', queue: [] } });
    }
    return Promise.resolve({ data: {} });
  });
  vi.mocked(mockedApi.post).mockImplementation((url: string) => {
    if (url === '/queue/patient/walk-in') {
      joined = true;
      return Promise.resolve({ data: {} });
    }
    if (url === '/queue/patient/leave') {
      joined = false;
      return Promise.resolve({ data: {} });
    }
    return Promise.resolve({ data: {} });
  });
}

function renderQueue() {
  return render(
    <MemoryRouter initialEntries={['/patient/queue']}>
      <CustomThemeProvider>
        <PatientQueueScreen />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

async function selectDoctor(user: ReturnType<typeof userEvent.setup>) {
  // Wait for the doctor list, then open the doctor's tracker.
  await screen.findByText('Dr. Maria Reyes');
  await user.click(screen.getByText('Dr. Maria Reyes'));
}

describe('T-PAT — patient queue (spec §4.6)', () => {
  beforeEach(() => {
    joined = false;
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    resetSocket();
    localStorage.clear();
    mockApi();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-PAT-04: the literal "None" never renders as a queue number; empty serving is an honest empty state', async () => {
    const user = userEvent.setup();
    renderQueue();
    await selectDoctor(user);
    expect(
      await screen.findByText('No one is being served right now'),
    ).toBeInTheDocument();
    expect(screen.queryByText('None')).toBeNull();
  });

  it('T-PAT-05a: the join confirm dialog names the doctor and the consequence', async () => {
    const user = userEvent.setup();
    renderQueue();
    await selectDoctor(user);
    await user.click(screen.getByRole('button', { name: 'Join Queue' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Dr. Maria Reyes');
    // The consequence of joining: the patient takes a place in line.
    expect(dialog).toHaveTextContent(/you will be added to the queue/i);
  });

  it('T-PAT-05b: confirming join calls the existing walk-in endpoint and updates the ticket', async () => {
    const user = userEvent.setup();
    renderQueue();
    await selectDoctor(user);
    await user.click(screen.getByRole('button', { name: 'Join Queue' }));
    await screen.findByRole('dialog');
    // Type a reason, then confirm.
    const reason = screen.getByPlaceholderText(/Regular checkup/i);
    await user.type(reason, 'Follow-up');
    await user.click(screen.getByRole('button', { name: /Confirm & Join/ }));
    expect(mockedApi.post).toHaveBeenCalledWith(
      '/queue/patient/walk-in',
      expect.objectContaining({ doctorUserId: 'u1', reasonForVisit: 'Follow-up' }),
    );
    // After the refresh the patient's own ticket shows their number,
    // their doctor, and what happens next.
    expect(await screen.findByText('Your ticket number')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText(/Stay nearby/)).toBeInTheDocument();
  });

  it('T-PAT-05c: leaving asks first — the confirm dialog names the doctor and the consequence', async () => {
    const user = userEvent.setup();
    joined = true; // start already in the queue
    renderQueue();
    expect(
      await screen.findByText('Your ticket number'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Leave Queue/ }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Dr. Maria Reyes');
    // The consequence of leaving: the place in line is lost.
    expect(dialog).toHaveTextContent(/lose your place/i);
    await user.click(screen.getByRole('button', { name: /^Leave queue$/ }));
    expect(mockedApi.post).toHaveBeenCalledWith('/queue/patient/leave');
  });
});
