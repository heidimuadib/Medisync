import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { StaffAppointmentDirector } from './director/StaffAppointmentDirector';
import { StaffAppointmentStats } from './UI/StaffAppointmentStats';
import type { Appointment } from './brain/appointmentTypes';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  const patch = vi.fn();
  return { default: { get, post, patch }, api: { get, post, patch } };
});

import mockedApi from '../../../api';

const now = new Date();
const year = now.getFullYear();
const month = String(now.getMonth() + 1).padStart(2, '0');

const appt1: Appointment = {
  id: 'a1',
  appointment_date: `${year}-${month}-10`,
  status: 'PENDING',
  reason_for_visit: 'Routine checkup',
  created_at: now.toISOString(),
  patient_id: 'p1',
  patient_first_name: 'Juan',
  patient_last_name: 'Dela Cruz',
  patient_phone: '09171234567',
  patient_email: 'juan@example.com',
  doctor_first_name: 'Ana',
  doctor_last_name: 'Reyes',
  doctor_specialization: 'General Physician',
};

const appt2: Appointment = {
  id: 'a2',
  appointment_date: `${year}-${month}-12`,
  status: 'APPROVED',
  reason_for_visit: 'Follow-up',
  created_at: now.toISOString(),
  patient_id: 'p2',
  patient_first_name: 'Maria',
  patient_last_name: 'Clara',
  patient_phone: '09171234568',
  patient_email: 'maria@example.com',
  doctor_first_name: 'Ana',
  doctor_last_name: 'Reyes',
  doctor_specialization: 'General Physician',
};

const appointments = [appt1, appt2];

function mockApiForAppointments() {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/staff/appointments') return Promise.resolve({ data: appointments });
    return Promise.resolve({ data: {} });
  });
  vi.mocked(mockedApi.patch).mockResolvedValue({ data: {} });
  vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
}

function renderDirector() {
  return render(
    <MemoryRouter initialEntries={['/staff/appointment']}>
      <CustomThemeProvider>
        <StaffAppointmentDirector />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderedCss() {
  return [...document.querySelectorAll('style')]
    .map((s) => s.textContent ?? '')
    .join('\n');
}

describe('T-STF — staff appointments (spec §4.17)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    vi.mocked(mockedApi.patch).mockReset();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-STF-07a: appointment stats are one plain line with real numbers', async () => {
    render(
      <MemoryRouter initialEntries={['/staff/appointment']}>
        <CustomThemeProvider>
          <StaffAppointmentStats
            stats={{ total: 2, PENDING: 1, APPROVED: 1, COMPLETED: 0, CANCELLED: 0, NO_SHOW: 0 }}
            statusFilter="ALL"
            setStatusFilter={vi.fn()}
            viewMode="cards"
          />
        </CustomThemeProvider>
      </MemoryRouter>,
    );
    const list = await screen.findByRole('list', { name: 'Appointment figures' });
    const inList = within(list);
    expect(inList.getByText('Total').closest('li')).toHaveTextContent('2');
    expect(inList.getByText('Pending').closest('li')).toHaveTextContent('1');
    expect(inList.getByText('Approved').closest('li')).toHaveTextContent('1');
    expect(inList.getByText('Done').closest('li')).toHaveTextContent('0');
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

  it('T-STF-07b: filters stay as real controls — search, month, year, view toggle', async () => {
    mockApiForAppointments();
    const user = userEvent.setup();
    renderDirector();
    await user.click(await screen.findByRole('button', { name: 'Card View' }));
    expect(screen.getByPlaceholderText(/Search patients or reasons/)).toBeInTheDocument();
    expect(screen.getByLabelText('Month')).toBeInTheDocument();
    expect(screen.getByLabelText('Year')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Card View' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Calendar View' })).toBeInTheDocument();
  });

  it('T-STF-07c: appointments render as a plain list, not a card grid', async () => {
    mockApiForAppointments();
    const user = userEvent.setup();
    renderDirector();
    await user.click(await screen.findByRole('button', { name: 'Card View' }));
    const list = await screen.findByRole('list', { name: 'Appointments' });
    const inList = within(list);
    expect(inList.getByText('Juan Dela Cruz')).toBeInTheDocument();
    expect(inList.getByText('Maria Clara')).toBeInTheDocument();
    expect(inList.getByText('Routine checkup')).toBeInTheDocument();
    expect(inList.getByText('Pending')).toBeInTheDocument();
    expect(inList.getByText('Approved')).toBeInTheDocument();
  });

  it('T-STF-07d: Approve and Decline stay in the list and call the same endpoint', async () => {
    mockApiForAppointments();
    const user = userEvent.setup();
    renderDirector();
    await user.click(await screen.findByRole('button', { name: 'Card View' }));
    const list = await screen.findByRole('list', { name: 'Appointments' });
    const row = within(list).getByText('Juan Dela Cruz').closest('li') as HTMLElement;
    await user.click(within(row).getByRole('button', { name: 'Approve' }));
    expect(mockedApi.patch).toHaveBeenCalledWith('/staff/appointments/a1', { status: 'APPROVED', reason: undefined });
  });

  it('T-STF-07e: opening an appointment shows a plain dialog, no gradient or purple', async () => {
    mockApiForAppointments();
    const user = userEvent.setup();
    renderDirector();
    await user.click(await screen.findByRole('button', { name: 'Card View' }));
    const list = await screen.findByRole('list', { name: 'Appointments' });
    await user.click(within(list).getByText('Juan Dela Cruz'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Appointment Details')).toBeInTheDocument();
    expect(within(dialog).getByText('Routine checkup')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Approve Appointment' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Decline' })).toBeInTheDocument();
    const css = renderedCss();
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/#8b5cf6/);
  });

  it('T-STF-07f: the calendar still renders the month with appointment counts', async () => {
    mockApiForAppointments();
    renderDirector();
    const monthName = now.toLocaleDateString('en-US', { month: 'long' });
    expect(await screen.findByText(new RegExp(`${monthName} ${year}`))).toBeInTheDocument();
    // One appointment on the 10th, one on the 12th — each day shows its own count.
    expect(screen.getAllByText('1 Appt').length).toBe(2);
  });

  it('T-STF-07g: the appointments page has no glass, gradient, or hover lift', async () => {
    mockApiForAppointments();
    renderDirector();
    await screen.findByText(/Appointments Console/);
    const css = renderedCss();
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
    expect(document.body.innerHTML).not.toMatch(/radial-gradient/);
  });
});
