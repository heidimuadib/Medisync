import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CustomThemeProvider } from '../../ThemeContext';
import { MessagingProvider } from './MessagingContext';
import { MessagingPage } from './MessagingPage';
import { MessagingFAB } from './MessagingFAB';
import { ChatThread } from './ChatThread';
import { CallOverlay } from './CallOverlay';
import type { Conversation, ChatMessage } from './types';

vi.mock('../../api', () => {
  const get = vi.fn();
  const post = vi.fn();
  return { default: { get, post }, api: { get, post } };
});

import mockedApi from '../../api';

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

vi.mock('../../socket', () => ({ default: mockSocket, socket: mockSocket }));

const convo1: Conversation = {
  id: 'u2',
  email: 'juan@example.com',
  role: 'PATIENT',
  name: 'Juan Dela Cruz',
  first_name: 'Juan',
  last_name: 'Dela Cruz',
  profile_picture_url: null,
  lastMessage: 'Good morning, what time is the clinic open?',
  lastMessageTime: new Date().toISOString(),
  unreadCount: 2,
};

const convo2: Conversation = {
  id: 'u3',
  email: 'maria@example.com',
  role: 'PATIENT',
  name: 'Maria Clara',
  first_name: 'Maria',
  last_name: 'Clara',
  profile_picture_url: null,
  lastMessage: 'Thank you!',
  lastMessageTime: new Date().toISOString(),
  unreadCount: 0,
};

const threadMessages: ChatMessage[] = [
  { id: 'm1', sender_id: 'u2', sender_role: 'PATIENT', content: 'Hello, I would like to ask about my queue number.', created_at: new Date().toISOString(), is_read: true },
  { id: 'm2', sender_id: 'u1', sender_role: 'STAFF', content: 'Hello Juan, you are number 12 in the queue.', created_at: new Date().toISOString(), is_read: true },
];

function mockApiForMessaging(conversations: Conversation[] = [convo1, convo2]) {
  vi.mocked(mockedApi.get).mockImplementation((url: string) => {
    if (url === '/conversations') return Promise.resolve({ data: conversations });
    if (url.startsWith('/users/patients')) return Promise.resolve({ data: { patients: [] } });
    if (url.startsWith('/chat/messages/')) return Promise.resolve({ data: { messages: threadMessages } });
    return Promise.resolve({ data: {} });
  });
  vi.mocked(mockedApi.post).mockResolvedValue({ data: {} });
}

function renderedCss() {
  return [...document.querySelectorAll('style')]
    .map((s) => s.textContent ?? '')
    .join('\n');
}

function renderThread(props: Partial<React.ComponentProps<typeof ChatThread>> = {}) {
  const onSendMessage = vi.fn();
  render(
    <MemoryRouter initialEntries={['/staff/messages']}>
      <CustomThemeProvider>
        <ChatThread
          conversation={convo1}
          messages={threadMessages}
          loading={false}
          currentUserId="u1"
          typingUsers={new Set()}
          onSendMessage={onSendMessage}
          onSendImage={vi.fn()}
          onSendFile={vi.fn()}
          onSendAudio={vi.fn()}
          onBack={vi.fn()}
          onTyping={vi.fn()}
          onCallAudio={vi.fn()}
          onCallVideo={vi.fn()}
          userRole="STAFF"
          {...props}
        />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
  return { onSendMessage };
}

function renderOverlay(props: Partial<React.ComponentProps<typeof CallOverlay>> = {}) {
  const onAnswer = vi.fn();
  const onReject = vi.fn();
  const onEndCall = vi.fn();
  render(
    <MemoryRouter initialEntries={['/staff/messages']}>
      <CustomThemeProvider>
        <CallOverlay
          isCalling={false}
          isRinging
          callType="audio"
          remoteStream={null}
          localStream={null}
          partnerName="Juan Dela Cruz"
          onAnswer={onAnswer}
          onReject={onReject}
          onEndCall={onEndCall}
          {...props}
        />
      </CustomThemeProvider>
    </MemoryRouter>,
  );
  return { onAnswer, onReject, onEndCall };
}

function renderMessagingPage() {
  return render(
    <MemoryRouter initialEntries={['/staff/messages']}>
      <CustomThemeProvider>
        <MessagingProvider userRole="STAFF">
          <MessagingPage userRole="STAFF" />
        </MessagingProvider>
      </CustomThemeProvider>
    </MemoryRouter>,
  );
}

describe('T-MSG — messaging (spec §4.9)', () => {
  beforeEach(() => {
    vi.mocked(mockedApi.get).mockReset();
    vi.mocked(mockedApi.post).mockReset();
    resetSocket();
    localStorage.clear();
    localStorage.setItem('user', JSON.stringify({ id: 'u1', first_name: 'Ana', last_name: 'Reyes' }));
    // useWebRTC pre-fetches TURN servers; never hit the network in tests.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('no network in tests')));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('T-MSG-01a: the messaging page has no glass, blur, or gradient overlay', async () => {
    mockApiForMessaging();
    renderMessagingPage();
    await screen.findByText('Juan Dela Cruz');
    const css = renderedCss();
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(document.body.innerHTML).not.toMatch(/rgba\(12, 19, 45/);
  });

  it('T-MSG-01b: the thread view has no blur and no gradient', async () => {
    renderThread();
    await screen.findByText('Hello Juan, you are number 12 in the queue.');
    const css = renderedCss();
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
  });

  it('T-MSG-01c: the call overlay has no blur, gradient, or dark glass', async () => {
    renderOverlay();
    await screen.findByText(/Incoming call from Juan Dela Cruz/);
    const css = renderedCss();
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/linear-gradient|radial-gradient/);
    expect(css).not.toMatch(/#1a1d21/);
  });

  it('T-MSG-02a: the incoming-call state has no pulsing avatar or ringing animation', async () => {
    renderOverlay();
    await screen.findByText(/Incoming call from Juan Dela Cruz/);
    const css = renderedCss();
    expect(css).not.toMatch(/@keyframes ringing/);
    expect(css).not.toMatch(/ringing-pulse|pulse-avatar/);
    expect(css).not.toMatch(/animation: 'ringing|animation: 'pulse/);
  });

  it('T-MSG-02b: the outgoing-call state says "Calling …" with no pulse', async () => {
    renderOverlay({ isCalling: true, isRinging: false });
    expect(await screen.findByText(/Calling Juan Dela Cruz/)).toBeInTheDocument();
    const css = renderedCss();
    expect(css).not.toMatch(/@keyframes pulse/);
    expect(css).not.toMatch(/pulse-avatar/);
  });

  it('T-MSG-03a: accept and decline are labelled buttons at least 44px', async () => {
    const { onAnswer, onReject } = renderOverlay();
    const answer = await screen.findByRole('button', { name: /answer/i });
    const decline = screen.getByRole('button', { name: /decline/i });
    const answerSize = Math.min(
      parseInt(window.getComputedStyle(answer).minHeight || '0', 10),
      parseInt(window.getComputedStyle(answer).minWidth || '0', 10),
    );
    const declineSize = Math.min(
      parseInt(window.getComputedStyle(decline).minHeight || '0', 10),
      parseInt(window.getComputedStyle(decline).minWidth || '0', 10),
    );
    expect(answerSize).toBeGreaterThanOrEqual(44);
    expect(declineSize).toBeGreaterThanOrEqual(44);
    expect(onAnswer).not.toHaveBeenCalled();
    expect(onReject).not.toHaveBeenCalled();
  });

  it('T-MSG-03b: accept and decline work keyboard-only, in reading order', async () => {
    const user = userEvent.setup();
    const { onAnswer, onReject } = renderOverlay();
    await screen.findByText(/Incoming call from Juan Dela Cruz/);
    await user.tab();
    expect(screen.getByRole('button', { name: /decline/i })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onReject).toHaveBeenCalledTimes(1);
    await user.tab();
    expect(screen.getByRole('button', { name: /answer/i })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it('T-MSG-04: the emoji picker opens and inserts the chosen emoji into the draft', async () => {
    const user = userEvent.setup();
    renderThread();
    await screen.findByText('Hello Juan, you are number 12 in the queue.');
    await user.click(screen.getByRole('button', { name: 'Add emoji' }));
    await user.click(screen.getByRole('button', { name: '😊' }));
    expect(screen.getByPlaceholderText('Aa')).toHaveValue('😊');
  });

  it('T-MSG-05a: the conversation list renders mocked threads with real names', async () => {
    mockApiForMessaging();
    renderMessagingPage();
    expect(await screen.findByText('Juan Dela Cruz')).toBeInTheDocument();
    expect(screen.getByText('Maria Clara')).toBeInTheDocument();
    expect(screen.getByText('Good morning, what time is the clinic open?')).toBeInTheDocument();
  });

  it('T-MSG-05b: an empty conversation list is an honest empty state, not a spinner', async () => {
    mockApiForMessaging([]);
    renderMessagingPage();
    expect(await screen.findByText('No conversations')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('T-MSG-05c: the floating messages panel is a plain solid panel, not glass', async () => {
    const user = userEvent.setup();
    mockApiForMessaging();
    render(
      <MemoryRouter initialEntries={['/staff/messages']}>
        <CustomThemeProvider>
          <MessagingProvider userRole="STAFF">
            <MessagingFAB userRole="STAFF" />
          </MessagingProvider>
        </CustomThemeProvider>
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: 'messages' }));
    await screen.findByText('Juan Dela Cruz');
    const css = renderedCss();
    expect(css).not.toMatch(/backdrop-filter/);
    expect(css).not.toMatch(/blur\(32px\)/);
    expect(css).not.toMatch(/rgba\(12, 19, 45/);
  });

  it('T-MSG-06: sent messages are blue, received messages are plain — no purple role colour', async () => {
    renderThread();
    await screen.findByText('Hello Juan, you are number 12 in the queue.');
    const css = renderedCss();
    expect(css).not.toMatch(/#a855f7/);
    expect(document.body.innerHTML).not.toMatch(/#a855f7/);
  });
});
