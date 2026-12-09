import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CustomThemeProvider } from '../../../ThemeContext';
import { QueueDisplayPage } from './QueueDisplayPage';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

import mockedApi from '../../../api';

// Socket stub with a handler registry so tests can emit server events.
// Declared via vi.hoisted so the mock factory (hoisted above the imports)
// can close over it.
const { mockSocket, emitSocket, resetSocket } = vi.hoisted(() => {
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
  };
  const emitSocket = (event: string, data?: unknown) => {
    for (const h of handlers[event] ?? []) h(data);
  };
  const resetSocket = () => {
    for (const key of Object.keys(handlers)) delete handlers[key];
    mockSocket.connect.mockClear();
    mockSocket.emit.mockClear();
    mockSocket.on.mockClear();
    mockSocket.off.mockClear();
  };
  return { mockSocket, emitSocket, resetSocket };
});

vi.mock('../../../socket', () => ({ default: mockSocket, socket: mockSocket }));

// Mocked queue payload, shaped exactly like the real endpoint returns it.
// Plain numbers on purpose: the old formatQueueNumber turned '7' for
// Dr. Smith into 'A-107', '12' for Dr. Jones into 'B-112', and '23' for
// Dr. Lee into 'C-123' — invented prefixes and +100.
const liveQueue = [
  { id: 'q1', queueNumber: '7', patientName: 'Ana Santos', doctorName: 'Dr. Smith', status: 'SERVING' },
  { id: 'q2', queueNumber: '12', patientName: 'Ben Cruz', doctorName: 'Dr. Jones', status: 'WAITING' },
  { id: 'q3', queueNumber: '23', patientName: 'Cia Lim', doctorName: 'Dr. Lee', status: 'WAITING' },
];

const updatedQueue = [
  { id: 'q2', queueNumber: '12', patientName: 'Ben Cruz', doctorName: 'Dr. Jones', status: 'SERVING' },
  { id: 'q3', queueNumber: '23', patientName: 'Cia Lim', doctorName: 'Dr. Lee', status: 'WAITING' },
  { id: 'q4', queueNumber: '24', patientName: 'Dan Reyes', doctorName: 'Dr. Santos', status: 'WAITING' },
];

function renderDisplay() {
  return render(
    <CustomThemeProvider>
      <QueueDisplayPage />
    </CustomThemeProvider>,
  );
}

beforeEach(() => {
  vi.mocked(mockedApi.get).mockReset();
  vi.mocked(mockedApi.post).mockReset();
  resetSocket();
  vi.mocked(mockedApi.get).mockResolvedValue({ data: liveQueue });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('T-QD — queue display /queue-display (spec §4.4, §5)', () => {
  it('T-QD-01: numbers render verbatim — no invented prefix, no +100', async () => {
    renderDisplay();
    expect(await screen.findByText('7')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('23')).toBeInTheDocument();
    // The old code rendered A-107 / B-112 / C-123 for these same rows.
    expect(document.body.textContent).not.toMatch(/A-107|B-112|C-123/);
    expect(document.body.textContent).not.toMatch(/[A-Z]-\d+/);
  });

  it('T-QD-02: loading renders while fetching', () => {
    vi.mocked(mockedApi.get).mockImplementation(() => new Promise(() => {}));
    renderDisplay();
    expect(screen.getByText('Checking the live queue…')).toBeInTheDocument();
  });

  it('T-QD-03: empty renders "No one is waiting right now"', async () => {
    vi.mocked(mockedApi.get).mockResolvedValue({ data: [] });
    renderDisplay();
    expect(await screen.findByText('No one is waiting right now')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check again' })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/A-\d+|\b7\b/);
  });

  it('T-QD-04: error renders a full error state with cause + retry, not only a toast', async () => {
    const user = userEvent.setup();
    vi.mocked(mockedApi.get).mockRejectedValue(new Error('Network Error'));
    renderDisplay();
    expect(await screen.findByText(/Couldn't load the live queue/)).toBeInTheDocument();
    expect(screen.getByText(/Trying again automatically/)).toBeInTheDocument();
    const retry = screen.getByRole('button', { name: 'Try again' });
    expect(retry).toBeInTheDocument();
    // The retry button refetches: a recovered backend renders the queue.
    vi.mocked(mockedApi.get).mockResolvedValue({ data: liveQueue });
    await user.click(retry);
    expect(await screen.findByText('7')).toBeInTheDocument();
  });

  it('T-QD-04b: error state retries automatically', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(mockedApi.get).mockRejectedValue(new Error('Network Error'));
      renderDisplay();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByText(/Couldn't load the live queue/)).toBeInTheDocument();
      const callsBefore = vi.mocked(mockedApi.get).mock.calls.length;
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15000);
      });
      expect(vi.mocked(mockedApi.get).mock.calls.length).toBeGreaterThan(callsBefore);
    } finally {
      vi.useRealTimers();
    }
  });

  it('T-QD-05: rendering the page emits no console.log', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    renderDisplay();
    expect(await screen.findByText('7')).toBeInTheDocument();
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('T-QD-06: voice announcements are removed — no sound control, nothing is spoken', async () => {
    const speakSpy = vi.fn();
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { speak: speakSpy, getVoices: () => [], cancel: vi.fn() },
    });
    renderDisplay();
    expect(await screen.findByText('7')).toBeInTheDocument();
    // No visible sound on/off control: the feature is gone, not toggled.
    expect(screen.queryByRole('button', { name: /sound/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /sound/i })).not.toBeInTheDocument();
    // A CALLING socket event must not speak: the old code announced the
    // patient by name through a gender-filtered voice list.
    vi.mocked(mockedApi.get).mockResolvedValue({ data: updatedQueue });
    emitSocket('queue:status_update', {
      status: 'CALLING',
      queueEntry: { ...updatedQueue[1], status: 'CALLING' },
    });
    expect(await screen.findByText('24')).toBeInTheDocument();
    expect(speakSpy).not.toHaveBeenCalled();
  });

  it('T-QD-07: a mocked queue:status_update re-renders from the new payload', async () => {
    renderDisplay();
    expect(await screen.findByText('7')).toBeInTheDocument();
    vi.mocked(mockedApi.get).mockResolvedValue({ data: updatedQueue });
    emitSocket('queue:status_update', { status: 'SERVING' });
    expect(await screen.findByText('24')).toBeInTheDocument();
    expect(screen.queryByText('7')).not.toBeInTheDocument();
    // Now Serving is 12, Next is 23, Upcoming is 24.
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('23')).toBeInTheDocument();
  });

  it('T-QD-07b: all five socket events stay subscribed, with the same names', async () => {
    renderDisplay();
    expect(await screen.findByText('7')).toBeInTheDocument();
    for (const event of [
      'queue:status_update',
      'queue:updated',
      'queue:global_update',
      'queue:doctor_update',
      'queue:patient_updated',
    ]) {
      expect(mockSocket.on).toHaveBeenCalledWith(event, expect.any(Function));
    }
    expect(mockSocket.emit).toHaveBeenCalledWith('join', { room: 'staff:all' });
  });

  it('T-QD-08: the error state contains no emoji as its only signal', async () => {
    vi.mocked(mockedApi.get).mockRejectedValue(new Error('Network Error'));
    renderDisplay();
    expect(await screen.findByText(/Couldn't load the live queue/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/⚠️/);
  });
});
