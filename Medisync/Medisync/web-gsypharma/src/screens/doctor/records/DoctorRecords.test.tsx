import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { DoctorRecordsScreen } from './DoctorRecordsScreen';
import { VitalsPanel } from './UI/VitalsPanel';
import { SOAPNotesPanel } from './UI/SOAPNotesPanel';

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

const patientPayload = {
  patients: [
    {
      id: 'p1',
      fullName: 'Juan Dela Cruz',
      dateOfBirth: '1980-01-01',
      gender: 'Male',
      bloodType: 'O+',
      allergies: ['Penicillin'],
      phoneNumber: '09171234567',
      address: 'Cebu City',
    },
  ],
};

const historyPayload = {
  records: [
    {
      case_id: 'c1',
      record_id: 'r1',
      visit_date: '2026-11-20',
      diagnosis: 'Hypertension',
      doctor_last_name: 'Reyes',
      doctor_specialization: 'General Medicine',
      chief_complaint: 'Headache',
      assessment: 'Stage 1 hypertension',
      subjective: 'Headache for 3 days',
      objective: 'BP 140/90',
      plan_notes: 'Monitor BP',
      plan_diagnostics: 'CBC',
      plan_medications: 'Amlodipine 5mg',
      plan_instructions: 'Low salt diet',
      follow_up_date: '2026-12-20',
      attachment_urls: [],
      vitals: {
        weight_kg: 70,
        height_cm: 170,
        systolic_bp: 140,
        diastolic_bp: 90,
        heart_rate_bpm: 80,
        respiratory_rate_bpm: 16,
        temperature_c: 36.8,
        oxygen_saturation_pct: 98,
      },
    },
  ],
};

const vitalsPayload = {
  vitals: [
    {
      id: 'v1',
      weight_kg: 70,
      height_cm: 170,
      systolic_bp: 140,
      diastolic_bp: 90,
      heart_rate_bpm: 80,
      respiratory_rate_bpm: 16,
      temperature_c: 36.8,
      oxygen_saturation_pct: 98,
      recorded_at: '2026-11-20T08:00:00Z',
      notes: 'Stable',
    },
  ],
};

function mockApi(historyMode: 'resolve' | 'never' = 'resolve') {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/doctor/patients') {
      return Promise.resolve({ data: patientPayload });
    }
    if (url === '/doctor/queue') {
      return Promise.resolve({ data: [] });
    }
    if (url === '/doctor/patients/p1/medical-records') {
      if (historyMode === 'never') return new Promise(() => {});
      return Promise.resolve({ data: historyPayload });
    }
    if (url === '/doctor/patients/p1/vitals') {
      return Promise.resolve({ data: vitalsPayload });
    }
    if (url === '/doctor/icd/search') {
      return Promise.resolve({
        data: [
          { code: '1A00', description: 'Cholera' },
          { code: '1A01', description: 'Typhoid fever' },
        ],
      });
    }
    return Promise.resolve({ data: {} });
  });
  vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
}

function renderRecords() {
  return render(
    <MemoryRouter initialEntries={['/doctor/records']}>
      <CustomThemeProvider>
        <DoctorRecordsScreen />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

function renderedCss() {
  return [...document.querySelectorAll('style')]
    .map((s) => s.textContent ?? '')
    .join('\n');
}

describe('T-DOC — doctor records (spec §4.13)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    resetSocket();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('T-DOC-04: history loading renders "Loading history…" text, not a skeleton pulse', async () => {
    mockApi('never');
    renderRecords();
    expect(await screen.findByText('Loading history…')).toBeInTheDocument();
    expect(document.querySelector('.MuiSkeleton-root')).toBeNull();
  });

  it('T-DOC-04b: no gradient, glass, or purple anywhere on the records screen', async () => {
    mockApi();
    renderRecords();
    await screen.findByPlaceholderText('Search patients...');
    const css = renderedCss();
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/#8b5cf6|#a855f7/);
  });

  it('T-DOC-05a: the consultation sheet renders with all its fields', async () => {
    const user = userEvent.setup();
    mockApi();
    renderRecords();
    await user.click(
      await screen.findByRole('button', { name: 'Start New Medical Thread' }, { timeout: 5000 }),
    );
    expect(await screen.findByText('Visit Information', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText(/Chief Complaint/i)).toBeInTheDocument();
    expect(screen.getByText('Vitals & Measurements')).toBeInTheDocument();
    expect(screen.getByText('BP (Sys/Dia)')).toBeInTheDocument();
    expect(screen.getByText('HR (bpm)')).toBeInTheDocument();
    expect(screen.getByText('Temp (°C)')).toBeInTheDocument();
    expect(screen.getByText('SpO2 (%)')).toBeInTheDocument();
    expect(screen.getByText('Clinical (SOAP)')).toBeInTheDocument();
    expect(screen.getByText(/S: Subjective/i)).toBeInTheDocument();
    expect(screen.getByText(/O: Objective/i)).toBeInTheDocument();
    expect(screen.getByText(/A: Assessment/i)).toBeInTheDocument();
    expect(screen.getByText(/Diagnosis \(ICD-11\)/i)).toBeInTheDocument();
    expect(screen.getByText('Plan & Management')).toBeInTheDocument();
    expect(screen.getByText(/Medication/i)).toBeInTheDocument();
    expect(screen.getByText(/Diagnostics/i)).toBeInTheDocument();
    expect(screen.getByText('Laboratory Results')).toBeInTheDocument();
    expect(screen.getByText('Scheduled Follow-up')).toBeInTheDocument();
  });

  it('T-DOC-05b: ICD-11 autocomplete searches and adds the chosen code', async () => {
    const user = userEvent.setup();
    mockApi();
    renderRecords();
    await user.click(
      await screen.findByRole('button', { name: 'Start New Medical Thread' }, { timeout: 5000 }),
    );
    const input = await screen.findByPlaceholderText(
      /Search ICD-11 disease or condition/,
    );
    await user.type(input, 'chol');
    expect(await screen.findByText('Cholera')).toBeInTheDocument();
    await user.click(screen.getByText('Cholera'));
    expect(screen.getByText('1A00')).toBeInTheDocument();
  });

  it('T-DOC-05c: the vitals panel renders its fields', async () => {
    render(
      <MemoryRouter initialEntries={['/doctor/records']}>
        <CustomThemeProvider>
          <VitalsPanel
            vitals={{
              weight: '70',
              height: '170',
              bp: '120/80',
              hr: '72',
              rr: '16',
              temp: '36.6',
              spo2: '98',
            }}
            isDark={false}
          />
        </CustomThemeProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Triage Vitals')).toBeInTheDocument();
    expect(screen.getByText('Blood Pressure')).toBeInTheDocument();
    expect(screen.getByText('Heart Rate')).toBeInTheDocument();
    expect(screen.getByText('Temperature')).toBeInTheDocument();
    expect(screen.getByText('O2 Saturation')).toBeInTheDocument();
    expect(screen.getByText('Weight')).toBeInTheDocument();
    expect(screen.getByText('Height')).toBeInTheDocument();
    expect(screen.getByText('120/80')).toBeInTheDocument();
  });

  it('T-DOC-05d: the SOAP notes panel renders its fields', async () => {
    render(
      <MemoryRouter initialEntries={['/doctor/records']}>
        <CustomThemeProvider>
          <SOAPNotesPanel
            soap={{
              chiefComplaint: '',
              subjective: '',
              objective: '',
              assessment: '',
              plan: '',
            }}
            updateSoap={vi.fn()}
            isDark={false}
          />
        </CustomThemeProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Clinical SOAP Notes')).toBeInTheDocument();
    expect(screen.getByText(/Chief Complaint/i)).toBeInTheDocument();
    expect(screen.getByText(/S - Subjective/i)).toBeInTheDocument();
    expect(screen.getByText(/O - Objective/i)).toBeInTheDocument();
    expect(screen.getByText(/A - Assessment/i)).toBeInTheDocument();
    expect(screen.getByText(/P - Plan/i)).toBeInTheDocument();
  });

  it('T-DOC-05e: history renders as a list of past cases, not a skeleton', async () => {
    mockApi();
    renderRecords();
    expect(await screen.findByText('Headache')).toBeInTheDocument();
    expect(screen.getByText(/1 clinical visit/)).toBeInTheDocument();
    expect(document.querySelector('.MuiSkeleton-root')).toBeNull();
  });
});
