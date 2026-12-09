import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { DoctorDashboardDirector } from './director/DoctorDashboardDirector';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

import mockedApi from '../../../api';

const nowIso = new Date().toISOString();

function mockApi(serving: boolean) {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/doctor/appointments/stats') {
      return Promise.resolve({
        data: { todayCount: 7, pending: 3, queueDone: 2, completed: 4 },
      });
    }
    if (url === '/doctor/appointments/today') {
      return Promise.resolve({
        data: {
          appointments: [
            {
              id: 'a1',
              appointmentTime: '09:00 AM',
              patient: { firstName: 'Juan', lastName: 'Dela Cruz' },
              reasonForVisit: 'Routine checkup',
              status: 'APPROVED',
            },
            {
              id: 'a2',
              appointmentTime: '10:30 AM',
              patient: { firstName: 'Maria', lastName: 'Clara' },
              reasonForVisit: 'Follow-up',
              status: 'UPCOMING',
            },
          ],
        },
      });
    }
    if (url === '/doctor/queue') {
      return Promise.resolve({
        data: serving
          ? [
              {
                id: 'q1',
                status: 'SERVING',
                queue_number: 'A-12',
                patient_name: 'Juan Dela Cruz',
                consultation_start_time: nowIso,
                reason_for_visit: 'Routine checkup',
                patient: { dateOfBirth: '1980-01-01', gender: 'Male' },
              },
              {
                id: 'q2',
                status: 'WAITING',
                queue_number: 'A-13',
                patient_name: 'Maria Clara',
              },
            ]
          : [
              {
                id: 'q2',
                status: 'WAITING',
                queue_number: 'A-13',
                patient_name: 'Maria Clara',
              },
            ],
      });
    }
    return Promise.resolve({ data: {} });
  });
}

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/doctor/dashboard']}>
      <CustomThemeProvider>
        <DoctorDashboardDirector />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderedCss() {
  return [...document.querySelectorAll('style')]
    .map((s) => s.textContent ?? '')
    .join('\n');
}

describe('T-DOC — doctor dashboard (spec §4.10)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    localStorage.clear();
    localStorage.setItem(
      'user',
      JSON.stringify({
        first_name: 'Ana',
        last_name: 'Reyes',
        specialization: 'General Practice',
      }),
    );
    mockApi(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-DOC-01a: the greeting is one plain line naming the doctor, not a hero heading', async () => {
    renderDashboard();
    const greeting = await screen.findByText(
      /Good (morning|afternoon|evening), Dr\. Reyes/,
    );
    expect(greeting.tagName).toBe('P');
  });

  it('T-DOC-02: "Today" figures render as a plain list with real numbers from the mocked state', async () => {
    renderDashboard();
    const list = await screen.findByRole('list', { name: 'Today' });
    const inList = within(list);
    expect(inList.getByText('Waiting')).toBeInTheDocument();
    expect(inList.getByText('3')).toBeInTheDocument();
    expect(inList.getByText('Done')).toBeInTheDocument();
    expect(inList.getByText('2')).toBeInTheDocument();
    expect(inList.getByText('Total today')).toBeInTheDocument();
    expect(inList.getByText('7')).toBeInTheDocument();
    expect(inList.getByText('Completed')).toBeInTheDocument();
    expect(inList.getByText('4')).toBeInTheDocument();
  });

  it('T-DOC-01b: no per-stat colours — no purple, no gradient, no glass anywhere on the dashboard', async () => {
    renderDashboard();
    await screen.findByText(/Good (morning|afternoon|evening), Dr\. Reyes/);
    const css = renderedCss();
    expect(css).not.toMatch(/#8b5cf6/);
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
  });

  it('T-DOC-01c: appointments stay a list with the status as plain text, not a pill', async () => {
    renderDashboard();
    // Names appear in both the consultation panel and the appointment list.
    expect((await screen.findAllByText('Juan Dela Cruz')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Maria Clara').length).toBeGreaterThan(0);
    expect(screen.getByText('APPROVED')).toBeInTheDocument();
    expect(screen.getByText('UPCOMING')).toBeInTheDocument();
    // No status pills (MUI Chips) anywhere on the dashboard.
    expect(document.querySelectorAll('.MuiChip-root').length).toBe(0);
  });

  it('T-DOC-01d: the active consultation shows the patient, reason, and End action', async () => {
    renderDashboard();
    expect((await screen.findAllByText('Juan Dela Cruz')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Routine checkup').length).toBeGreaterThan(0);
    expect(
      screen.getByRole('button', { name: 'End Consultation' }),
    ).toBeInTheDocument();
  });

  it('T-DOC-01e: with no active consultation, the panel offers to call the next patient', async () => {
    mockApi(false);
    renderDashboard();
    expect(
      await screen.findByText('Ready for the next patient'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Call Next Patient' }),
    ).toBeInTheDocument();
  });
});
