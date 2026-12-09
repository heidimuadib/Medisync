import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Button, TextField } from '@mui/material';
import { CustomThemeProvider } from '../ThemeContext';
import { setViewportWidth, setPrefersReducedMotion } from './setup';

vi.mock('../api', () => {
  const get = vi.fn();
  return { default: { get }, api: { get } };
});

vi.mock('../socket', () => {
  const on = vi.fn();
  const emit = vi.fn();
  const connect = vi.fn();
  const disconnect = vi.fn();
  return {
    default: { on, emit, connect, disconnect, connected: false },
    socket: { on, emit, connect, disconnect, connected: false },
  };
});

import mockedApi from '../api';
import mockedSocket from '../socket';

const LocationProbe = () => {
  const loc = useLocation();
  return <div data-testid="location">{loc.pathname}</div>;
};

describe('T-SETUP — test harness', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedSocket.on).mockReset();
    vi.mocked(mockedSocket.emit).mockReset();
  });

  it('T-SETUP-01: the Vitest runner executes', () => {
    expect(true).toBe(true);
  });

  it('T-SETUP-02: a route can be rendered with MemoryRouter', () => {
    render(
      <MemoryRouter initialEntries={['/patient/queue']}>
        <Routes>
          <Route path="/patient/queue" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('location')).toHaveTextContent('/patient/queue');
  });

  it('T-SETUP-03: MUI Button/TextField render inside the real CustomThemeProvider', () => {
    render(
      <CustomThemeProvider>
        <Button>Save</Button>
        <TextField label="Email" />
      </CustomThemeProvider>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('T-SETUP-04: api.get("/queue/public-clinic-queue") can be mocked to loading / data / empty / 500', async () => {
    const get = vi.mocked(mockedApi.get);
    const live = {
      data: {
        nowServing: { queueNumber: 'A-12', doctorName: 'Dr. Reyes' },
        next: [{ queueNumber: 'A-13' }],
        upcoming: [],
      },
    };
    get.mockResolvedValueOnce(live);
    await expect(mockedApi.get('/queue/public-clinic-queue')).resolves.toEqual(live);

    get.mockResolvedValueOnce({ data: [] });
    await expect(mockedApi.get('/queue/public-clinic-queue')).resolves.toEqual({ data: [] });

    get.mockRejectedValueOnce({ response: { status: 500 } });
    await expect(mockedApi.get('/queue/public-clinic-queue')).rejects.toMatchObject({
      response: { status: 500 },
    });
    expect(get).toHaveBeenCalledWith('/queue/public-clinic-queue');
  });

  it('T-SETUP-05: socket.on/emit can be stubbed and no real connection is attempted', () => {
    const handler = vi.fn();
    mockedSocket.on('queue:status_update', handler);
    expect(mockedSocket.on).toHaveBeenCalledWith('queue:status_update', handler);
    mockedSocket.emit('queue:join', { doctorId: 'd1' });
    expect(mockedSocket.emit).toHaveBeenCalledWith('queue:join', { doctorId: 'd1' });
    expect(mockedSocket.connected).toBe(false);
    expect(mockedSocket.connect).not.toHaveBeenCalled();
  });

  it('T-SETUP-06: matchMedia prefers-reduced-motion can be set true and false per test', () => {
    setPrefersReducedMotion(true);
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    setPrefersReducedMotion(false);
    expect(window.matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
    setViewportWidth(390);
    expect(window.matchMedia('(min-width:1200px)').matches).toBe(false);
    setViewportWidth(1440);
    expect(window.matchMedia('(min-width:1200px)').matches).toBe(true);
  });
});
