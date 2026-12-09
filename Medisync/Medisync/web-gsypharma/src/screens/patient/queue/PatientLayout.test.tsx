import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { CustomThemeProvider } from '../../../ThemeContext';
import { setViewportWidth } from '../../../test/setup';

vi.mock('../../../modules/messaging', () => ({
  MessagingProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  MessagingFAB: () => null,
  useMessaging: () => ({
    isCalling: false,
    isRinging: false,
    callType: 'audio',
    localStream: null,
    remoteStream: null,
    activeConversation: null,
    answerCall: vi.fn(),
    endCall: vi.fn(),
    toggleMute: vi.fn(),
    toggleVideo: vi.fn(),
    incomingOffer: null,
    conversations: [],
  }),
}));

vi.mock('../../../modules/messaging/CallOverlay', () => ({
  CallOverlay: () => <div data-testid="call-overlay" />,
}));

vi.mock('../../../api', () => ({
  default: { get: vi.fn().mockResolvedValue({ data: {} }) },
}));

import { PatientLayout } from './PatientLayout';

function renderedCss() {
  return [...document.querySelectorAll('style')].map((s) => s.textContent ?? '').join('\n');
}

function uniqueLinkLabels() {
  // The mobile drawer copy is keepMounted in the DOM but hidden; include
  // hidden elements and dedupe, so the assertion is about nav structure
  // and order, not about jsdom's media-query evaluation.
  const labels = screen
    .getAllByRole('link', { hidden: true })
    .map((el) => el.textContent?.trim() ?? '');
  return [...new Set(labels)];
}

function renderLayout(width = 1440) {
  setViewportWidth(width);
  return render(
    <MemoryRouter initialEntries={['/patient/dashboard']}>
      <CustomThemeProvider>
        <Routes>
          <Route path="/patient/*" element={<PatientLayout />}>
            <Route path="dashboard" element={<div>Patient dashboard</div>} />
          </Route>
        </Routes>
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

describe('PatientLayout — shared chrome (spec §4.20)', () => {
  it('has no dark-mode toggle', () => {
    renderLayout();
    expect(screen.queryByText('Light Mode')).toBeNull();
    expect(screen.queryByText('Dark Mode')).toBeNull();
  });

  it('keeps the same nav items in the same order on desktop', () => {
    renderLayout(1440);
    expect(uniqueLinkLabels()).toEqual([
      'Dashboard',
      'Queue Status',
      'Appointments',
      'Messages',
      'My Profile',
    ]);
  });

  it('T-PAT-12: still hides "Messages" from the sidebar on mobile', () => {
    renderLayout(390);
    expect(screen.queryByText('Messages')).toBeNull();
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThan(0);
  });

  it('sidebar is solid white — no gradient, no blur, no glow in the rendered styles', () => {
    renderLayout();
    const css = renderedCss();
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/#8b5cf6|rgba\(139,\s*92,\s*246/);
    expect(css).not.toMatch(/text-shadow|0 0 20px rgba\(59,\s*130,\s*246/);
  });

  it('keeps CallOverlay mounted', () => {
    renderLayout();
    expect(screen.getByTestId('call-overlay')).toBeInTheDocument();
  });
});
