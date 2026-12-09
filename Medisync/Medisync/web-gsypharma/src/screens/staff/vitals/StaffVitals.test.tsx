import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import VitalsDirector from './director/VitalsDirector';
import { VitalsInputPanel } from './UI/VitalsInputPanel';
import { VitalsHistoryPanel } from './UI/VitalsHistoryPanel';
import type { VitalsPatient, VitalsForm } from './brain/useVitalsState';

vi.mock('../../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

import mockedApi from '../../../api';

const todayIso = new Date().toISOString();

const patient1: VitalsPatient = {
  id: 'p1',
  name: 'Juan Dela Cruz',
  ticketNumber: 'A-12',
  queueNumber: 12,
  age: 45,
  gender: 'Male',
  status: 'needs_vitals',
  avatarInitials: 'JD',
};

const patient2: VitalsPatient = {
  id: 'p2',
  name: 'Maria Santos',
  ticketNumber: 'A-13',
  queueNumber: 13,
  age: 32,
  gender: 'Female',
  status: 'updated',
  avatarInitials: 'MS',
};

const emptyForm: VitalsForm = {
  bp: '', hr: '', rr: '', temp: '', spo2: '', weight: '', height: '', notes: '',
};

function mockApiForVitals(history: unknown[] = []) {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/staff/patients') {
      return Promise.resolve({ data: { patients: [patient1, patient2] } });
    }
    if (url.startsWith('/staff/patients/p1/vitals')) {
      return Promise.resolve({ data: { vitals: history } });
    }
    if (url.includes('/vitals')) return Promise.resolve({ data: { vitals: [] } });
    return Promise.resolve({ data: {} });
  });
  vi.mocked(mockedApi.post).mockResolvedValue({ data: { id: 'v1' } });
}

function renderDirector() {
  return render(
    <MemoryRouter initialEntries={['/staff/vitals']}>
      <CustomThemeProvider>
        <VitalsDirector />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderedCss() {
  return [...document.querySelectorAll('style')]
    .map((s) => s.textContent ?? '')
    .join('\n');
}

describe('T-STF — staff vitals (spec §4.18)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-STF-05a: vitals input fields render in the same order as today', async () => {
    render(
      <MemoryRouter initialEntries={['/staff/vitals']}>
        <CustomThemeProvider>
          <VitalsInputPanel
            patient={patient1}
            form={emptyForm}
            bmi=""
            bmiStatus={{ label: '--', color: '#94a3b8' }}
            onChange={vi.fn()}
            onSave={vi.fn()}
            onClear={vi.fn()}
            saving={false}
            error={null}
          />
        </CustomThemeProvider>
      </MemoryRouter>,
    );
    await screen.findByText('Juan Dela Cruz');
    const body = document.body.innerHTML;
    const order = [
      'Blood Pressure',
      'Heart Rate',
      'Temperature',
      'Respiratory Rate',
      'Oxygen Saturation',
      'Weight',
      'Height',
      'Notes (Optional)',
    ];
    let last = -1;
    for (const label of order) {
      const idx = body.indexOf(label);
      expect(idx).toBeGreaterThan(last);
      last = idx;
    }
    // The save action is still there, in the same place.
    expect(screen.getByRole('button', { name: 'Save Vitals' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
  });

  it('T-STF-05b: saving with no vitals entered shows an inline validation error, not only a toast', async () => {
    const user = userEvent.setup();
    mockApiForVitals();
    renderDirector();
    // The first patient is auto-selected on load.
    await user.click(await screen.findByRole('button', { name: 'Save Vitals' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/enter at least one vital sign/i);
    // Inline means inside the form panel — not a floating toast.
    expect(alert.closest('.MuiSnackbar-root')).toBeNull();
    expect(mockedApi.post).not.toHaveBeenCalled();
  });

  it('T-STF-05c: vitals history renders as a plain table with a text loading state', async () => {
    const history = [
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
        recorded_by_first_name: 'Ana',
        recorded_by_last_name: 'Reyes',
        notes: 'Stable',
      },
    ];
    mockApiForVitals(history);
    renderDirector();
    // The first patient is auto-selected on load, so its history loads.
    const table = await screen.findByRole('table');
    const inTable = within(table);
    expect(inTable.getByText('120/80')).toBeInTheDocument();
    expect(inTable.getByText('72')).toBeInTheDocument();
    expect(inTable.getByText('36.6°C')).toBeInTheDocument();
    expect(inTable.getByText('98%')).toBeInTheDocument();
    expect(inTable.getByText('Stable')).toBeInTheDocument();
  });

  it('T-STF-05d: when the patients endpoint fails, no invented patients appear', async () => {
    vi.mocked(mockedApi.get).mockRejectedValue(new Error('backend down'));
    renderDirector();
    expect(await screen.findByText('No patients found')).toBeInTheDocument();
    expect(screen.queryByText('Juan Dela Cruz')).toBeNull();
    expect(screen.queryByText('Maria Santos')).toBeNull();
    expect(screen.queryByText('Pedro Reyes')).toBeNull();
  });

  it('T-STF-05e: the vitals page has no gradient, glass, or purple', async () => {
    mockApiForVitals();
    renderDirector();
    // The name appears twice: once in the patient list, once in the
    // input panel header for the auto-selected patient.
    expect((await screen.findAllByText('Juan Dela Cruz')).length).toBe(2);
    const css = renderedCss();
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/#8b5cf6|#6366f1|#a78bfa/);
    expect(document.body.innerHTML).not.toMatch(/radial-gradient/);
  });

  it('T-STF-05f: history loading is a plain line, not a skeleton pulse', async () => {
    render(
      <MemoryRouter initialEntries={['/staff/vitals']}>
        <CustomThemeProvider>
          <VitalsHistoryPanel
            history={[]}
            loading
            filter="all"
            onFilterChange={vi.fn()}
          />
        </CustomThemeProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Loading history…')).toBeInTheDocument();
    expect(document.body.querySelector('.MuiSkeleton-root')).toBeNull();
  });
});
