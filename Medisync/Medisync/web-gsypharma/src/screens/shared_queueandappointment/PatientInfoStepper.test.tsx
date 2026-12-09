import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CustomThemeProvider } from '../../ThemeContext';
import { PatientInfoStepper } from './PatientInfoStepper';

vi.mock('../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

import mockedApi from '../../api';

function renderStepper() {
  return render(
    <CustomThemeProvider>
      <PatientInfoStepper mode="queue" open onClose={vi.fn()} onSuccess={vi.fn()} />
    </CustomThemeProvider>,
  );
}

describe('PatientInfoStepper — step indicator (spec §4.20)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    vi.mocked(mockedApi.get).mockImplementation((url: string) => {
      if (url === '/users/doctors') {
        return Promise.resolve({
          data: { doctors: [{ user_id: 'u1', first_name: 'Maria', last_name: 'Reyes' }] },
        });
      }
      if (url.startsWith('/staff/patients?search=')) {
        return Promise.resolve({
          data: {
            patients: [
              {
                id: 'p1',
                first_name: 'Ana',
                last_name: 'Santos',
                email: 'ana@example.com',
                phone_number: '09123456789',
                date_of_birth: '1990-01-01',
                gender: 'FEMALE',
                address: 'Barangay 1, Cebu City, Cebu',
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the step indicator as plain text and keeps the 4 steps in order', async () => {
    const user = userEvent.setup();
    renderStepper();
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Step 1 of 4 — Find patient')).toBeInTheDocument();

    // Search for an existing patient and select them to reach step 2.
    await user.type(within(dialog).getByPlaceholderText('Name or email...'), 'Ana');
    await user.click(within(dialog).getByRole('button', { name: 'Search' }));
    expect(await within(dialog).findByText('Ana Santos')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Select' }));
    expect(
      await within(dialog).findByText('Step 2 of 4 — Confirm'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Confirm Patient')).toBeInTheDocument();
  });
});
