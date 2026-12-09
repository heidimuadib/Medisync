import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CustomThemeProvider } from '../../ThemeContext';
import App from '../../App';

vi.mock('../../modules/messaging', () => ({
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
  MessagingPage: () => <div>Messages</div>,
}));

vi.mock('../../modules/messaging/CallOverlay', () => ({
  CallOverlay: () => <div data-testid="call-overlay" />,
}));

vi.mock('../../api', () => {
  const get = vi.fn().mockResolvedValue({ data: {} });
  const post = vi.fn().mockResolvedValue({ data: {} });
  return { default: { get, post }, api: { get, post } };
});

describe('T-PAT-11 — /patient/vitals placeholder (spec §6)', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('token', 'test-token');
    window.history.pushState({}, '', '/patient/vitals');
  });

  afterEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
    vi.restoreAllMocks();
  });

  it('T-PAT-11: /patient/vitals still renders exactly "Vitals Coming Soon" (unchanged)', async () => {
    render(
      <CustomThemeProvider>
        <App />
      </CustomThemeProvider>,
    );
    expect(await screen.findByText('Vitals Coming Soon')).toBeInTheDocument();
  });
});
