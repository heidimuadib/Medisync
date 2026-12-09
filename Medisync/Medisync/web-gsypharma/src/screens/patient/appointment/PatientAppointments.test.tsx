import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { AppointmentDirector } from './director/AppointmentDirector';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  const patch = vi.fn();
  const del = vi.fn();
  return {
    default: { get, post, patch, delete: del },
    api: { get, post, patch, delete: del },
  };
});

import mockedApi from '../../../api';

// Dates inside the current month so the director's default month/year
// filter shows them; both PENDING/APPROVED so the Upcoming tab shows them.
function isoDate(offsetDays: number) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

const aptDate1 = isoDate(1);
const aptDate2 = isoDate(3);

const appointmentsPayload = {
  appointments: [
    {
      id: 'a1',
      appointmentDate: aptDate1,
      doctor_first_name: 'Maria',
      doctor_last_name: 'Reyes',
      doctor: { specialization: 'General Physician', profile_picture_url: '' },
      status: 'APPROVED',
      reasonForVisit: 'Follow-up',
    },
    {
      id: 'a2',
      appointmentDate: aptDate2,
      doctor_first_name: 'Jose',
      doctor_last_name: 'Santos',
      doctor: { specialization: 'Cardiologist', profile_picture_url: '' },
      status: 'PENDING',
      reasonForVisit: 'Checkup',
    },
  ],
  stats: { total: 2, pending: 1, approved: 1, completed: 0, cancelled: 0 },
};

const doctorsPayload = {
  doctors: [
    {
      id: 'd1',
      userId: 'u1',
      firstName: 'Maria',
      lastName: 'Reyes',
      specialization: 'General Physician',
      isAvailable: true,
      profilePictureUrl: '',
      status: 'Accepting',
      bio: '',
      clinic: '',
    },
  ],
};

function formatDate(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function mockApi() {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/patient/appointments') {
      return Promise.resolve({ data: appointmentsPayload });
    }
    if (url === '/patient/doctors') {
      return Promise.resolve({ data: doctorsPayload });
    }
    return Promise.resolve({ data: {} });
  });
  vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
  vi.mocked(mockedApi.patch).mockResolvedValue({ data: {} });
  vi.mocked(mockedApi.delete).mockResolvedValue({ data: {} });
}

function renderAppointments() {
  return render(
    <MemoryRouter initialEntries={['/patient/appointments']}>
      <CustomThemeProvider>
        <AppointmentDirector />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

async function openWizard(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: /Book appointment/i }));
  return screen.getByRole('dialog');
}

describe('T-PAT — patient appointments + booking wizard (spec §4.7)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    vi.mocked(mockedApi.patch).mockReset();
    vi.mocked(mockedApi.delete).mockReset();
    localStorage.clear();
    mockApi();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-PAT-08: appointments render as a list with their real dates; no invented counts', async () => {
    renderAppointments();
    const list = await screen.findByRole('list');
    expect(within(list).getByText(/Dr\. Maria Reyes/)).toBeInTheDocument();
    expect(within(list).getByText(/Dr\. Jose Santos/)).toBeInTheDocument();
    // Real dates from the mocked response, formatted — the old card grid
    // showed no date at all, only the word "Scheduled". The date sits
    // inside a longer line ("General Physician — Thu, Dec 3, 2026"), so
    // match it as a substring.
    expect(within(list).getByText(formatDate(aptDate1), { exact: false })).toBeInTheDocument();
    expect(within(list).getByText(formatDate(aptDate2), { exact: false })).toBeInTheDocument();
    expect(screen.queryByText('Scheduled')).toBeNull();
    // Stats are a single plain line built only from the real backend stats.
    expect(screen.getByText(/Pending \(1\)/)).toBeInTheDocument();
    expect(screen.getByText(/Approved \(1\)/)).toBeInTheDocument();
    // No invented doctor rating/review counts anywhere on the screen.
    expect(screen.queryByText(/4\.9/)).toBeNull();
    expect(screen.queryByText(/120 reviews/)).toBeNull();
  });

  it('T-PAT-07a: Next with no doctor selected cannot submit and shows a named inline error', async () => {
    const user = userEvent.setup();
    renderAppointments();
    await screen.findByText(/Dr\. Maria Reyes/);
    const dialog = await openWizard(user);
    expect(within(dialog).getByText('Step 1 of 3 — Choose a doctor')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Next Step' }));
    expect(
      await within(dialog).findByText('Choose a doctor to continue.'),
    ).toBeInTheDocument();
    // Still on step 1.
    expect(within(dialog).getByText('Step 1 of 3 — Choose a doctor')).toBeInTheDocument();
    expect(mockedApi.post).not.toHaveBeenCalled();
  });

  it('T-PAT-07b: Next with no date selected cannot submit and shows a named inline error', async () => {
    const user = userEvent.setup();
    renderAppointments();
    await screen.findByText(/Dr\. Maria Reyes/);
    const dialog = await openWizard(user);
    const doctorButton = within(dialog).getByRole('button', { name: /Dr\. Maria Reyes/ });
    doctorButton.focus();
    await user.keyboard('{Enter}');
    await user.click(within(dialog).getByRole('button', { name: 'Next Step' }));
    expect(
      await within(dialog).findByText('Step 2 of 3 — Choose a date'),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Next Step' }));
    expect(
      await within(dialog).findByText('Choose a date to continue.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Step 2 of 3 — Choose a date')).toBeInTheDocument();
    expect(mockedApi.post).not.toHaveBeenCalled();
  });

  it('T-PAT-06: the 3-step wizard completes keyboard-only with mocked data', async () => {
    const user = userEvent.setup();
    renderAppointments();
    await screen.findByText(/Dr\. Maria Reyes/);
    const dialog = await openWizard(user);

    // Step 1 — choose a doctor, keyboard only.
    expect(within(dialog).getByText('Step 1 of 3 — Choose a doctor')).toBeInTheDocument();
    const doctorButton = within(dialog).getByRole('button', { name: /Dr\. Maria Reyes/ });
    doctorButton.focus();
    await user.keyboard('{Enter}');
    expect(doctorButton).toHaveAttribute('aria-pressed', 'true');
    const nextButton = within(dialog).getByRole('button', { name: 'Next Step' });
    nextButton.focus();
    await user.keyboard('{Enter}');

    // Step 2 — choose a date, keyboard only. Move to next month so the
    // 15th is always in the future, then pick it.
    expect(
      await within(dialog).findByText('Step 2 of 3 — Choose a date'),
    ).toBeInTheDocument();
    const nextMonth = within(dialog).getByRole('button', { name: 'Next month' });
    nextMonth.focus();
    await user.keyboard('{Enter}');
    const dayButton = within(dialog).getByRole('button', { name: '15' });
    dayButton.focus();
    await user.keyboard('{Enter}');
    const nextButton2 = within(dialog).getByRole('button', { name: 'Next Step' });
    nextButton2.focus();
    await user.keyboard('{Enter}');

    // Step 3 — confirm, keyboard only.
    expect(
      await within(dialog).findByText('Step 3 of 3 — Confirm your booking'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/Dr\. Maria Reyes/)).toBeInTheDocument();
    const confirmButton = within(dialog).getByRole('button', { name: 'Confirm Booking' });
    confirmButton.focus();
    await user.keyboard('{Enter}');

    const nextMonthDate = new Date();
    nextMonthDate.setMonth(nextMonthDate.getMonth() + 1);
    const expectedDate = `${nextMonthDate.getFullYear()}-${String(
      nextMonthDate.getMonth() + 1,
    ).padStart(2, '0')}-15`;
    expect(mockedApi.post).toHaveBeenCalledWith(
      '/patient/appointments',
      expect.objectContaining({ doctorUserId: 'u1', appointmentDate: expectedDate }),
    );
  });
});
