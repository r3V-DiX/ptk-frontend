import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { LlmPayloadReveal, LlmSpan, LlmTrace } from '@/features/platform-admin/types';

vi.mock('@/features/platform-admin/services/platform-admin.service', () => ({
  platformAdminAPI: { llmObservability: { getTrace: vi.fn(), revealPayload: vi.fn() } },
}));

import { platformAdminAPI } from '@/features/platform-admin/services/platform-admin.service';
import { LlmTraceModal, traceLatencyMs } from '@/app/admin/llm-observability/_components/LlmTraceModal';
import { formatLocalDateTime } from '@/app/admin/llm-observability/_lib/chart-utils';
import { findMatches, formatSegments } from '@/app/admin/llm-observability/_lib/payload-format';

const api = vi.mocked(platformAdminAPI.llmObservability);

const TRACE = '0123456789abcdef0123456789abcdef';
const SPAN = '0123456789abcdef';
const OTHER_SPAN = 'fedcba9876543210';
vi.setConfig({ testTimeout: 30_000 });

function span(over: Partial<LlmSpan> = {}): LlmSpan {
  return {
    id: 'row-1', trace_id: TRACE, span_id: SPAN, parent_span_id: null,
    started_at: '2026-01-02T10:00:00.000Z', ended_at: '2026-01-02T10:00:01.000Z',
    feature: 'remediation', operation_type: 'llm', provider: 'bedrock', model: 'model-alpha',
    status: 'ok', error_type: null, error_message: null, input_tokens: 10, output_tokens: 5, total_tokens: 15,
    tokens_estimated: false, estimated_cost_usd: 0.001, cost_status: 'priced', latency_ms: 1000, attempt: 1,
    ...over,
  };
}

function trace(over: Partial<LlmTrace> = {}): LlmTrace {
  return {
    trace_id: TRACE,
    spans: [span(), span({ id: 'row-2', span_id: OTHER_SPAN, attempt: 2, started_at: '2026-01-02T10:00:02.000Z', ended_at: '2026-01-02T10:00:03.000Z' })],
    payload_capture_enabled: true,
    payloads: [{ span_id: SPAN, expires_at: '2026-01-09T10:00:00.000Z' }],
    ...over,
  };
}

function reveal(over: Partial<LlmPayloadReveal> = {}): LlmPayloadReveal {
  return {
    trace_id: TRACE, span_id: SPAN, feature: 'remediation',
    messages: [
      { role: 'system', content: 'You are a security engineer.' },
      { role: 'user', content: 'Target: app.example.com\napi_key = [REDACTED]' },
      { role: 'assistant', content: 'Earlier answer' },
    ],
    prompt_chars: 90, prompt_truncated: false, prompt_omitted_messages: 0,
    response: '{"steps":["patch"]}', response_chars: 19, response_truncated: false,
    target: 'app.example.com', url: 'app.example.com/login',
    created_at: '2026-01-02T10:00:01.000Z', expires_at: '2026-01-09T10:00:00.000Z',
    ...over,
  };
}

function renderDrawer(props: Partial<React.ComponentProps<typeof LlmTraceModal>> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const ui = (next: Partial<React.ComponentProps<typeof LlmTraceModal>>) => (
    <QueryClientProvider client={client}>
      <LlmTraceModal traceId={TRACE} trigger={null} onClose={vi.fn()} {...next} />
    </QueryClientProvider>
  );
  const view = render(ui(props));
  return { ...view, update: (next: Partial<React.ComponentProps<typeof LlmTraceModal>>) => view.rerender(ui(next)) };
}

const revealButton = () => screen.findByRole('button', { name: 'Reveal prompt & response' });
const openTab = (user: ReturnType<typeof userEvent.setup>, name: RegExp) => user.click(screen.getByRole('tab', { name }));

function httpError(status: number) {
  return Object.assign(new Error(`HTTP ${status}`), { response: { status, data: {} }, isAxiosError: true });
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getTrace.mockResolvedValue(trace());
  api.revealPayload.mockResolvedValue(reveal());
});

describe('LLM trace popup: stored prompt and response', () => {
  it('displays the span timestamp in the browser local timezone with timezone abbreviation', async () => {
    renderDrawer();
    const dialog = await screen.findByRole('dialog', { name: 'Trace' });
    const expected = formatLocalDateTime('2026-01-02T10:00:00.000Z');
    const timeEl = await within(dialog).findByText(expected);
    expect(timeEl.tagName).toBe('TIME');
    expect(timeEl).toHaveAttribute('dateTime', '2026-01-02T10:00:00.000Z');
  });

  it('keeps the old sentence when capture is off (and for an older server with no payload fields)', async () => {
    api.getTrace.mockResolvedValue({ trace_id: TRACE, spans: [span()] });
    renderDrawer();
    expect(await screen.findByText('No prompt, response, target or URL is stored.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reveal/i })).not.toBeInTheDocument();
  });

  it('says a call was not captured when capture is on but it has no payload', async () => {
    api.getTrace.mockResolvedValue(trace({ payloads: [] }));
    renderDrawer();
    expect(await screen.findByText('Prompt and response not captured')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reveal/i })).not.toBeInTheDocument();
  });

  it('offers Reveal only for the attempt that has a stored payload, and requests nothing until it is clicked', async () => {
    const user = userEvent.setup();
    renderDrawer();
    await revealButton();
    expect(screen.queryByText('You are a security engineer.')).not.toBeInTheDocument();
    expect(api.revealPayload).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /Attempt 2/ }));
    expect(screen.queryByRole('button', { name: /reveal/i })).not.toBeInTheDocument();
    expect(screen.getByTestId('llm-not-captured')).toHaveTextContent('Not stored for this call');
  });

  it('reveals the messages role by role, in order, then the response, with one request', async () => {
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await revealButton());

    await waitFor(() => expect(api.revealPayload).toHaveBeenCalledWith(TRACE, SPAN));
    const prompt = await screen.findByTestId('llm-payload');
    const blocks = within(prompt).getAllByRole('listitem');
    expect(blocks.map(b => b.getAttribute('data-role'))).toEqual(['system', 'user', 'assistant']);
    expect(blocks[0]).toHaveTextContent('You are a security engineer.');
    expect(blocks[1].textContent).toContain('Target: app.example.com\napi_key = [REDACTED]');
    expect(blocks[2]).toHaveTextContent('Earlier answer');
    expect(screen.queryByText(/Truncated:/)).not.toBeInTheDocument();

    await openTab(user, /Response/);
    expect(screen.getByTestId('llm-payload').querySelector('pre')).toHaveTextContent('{"steps":["patch"]}');
    await openTab(user, /Details/);
    expect(screen.getByText('app.example.com/login')).toBeInTheDocument();
    expect(api.revealPayload).toHaveBeenCalledTimes(1);
  });

  it('collapses a card and copies its text', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    renderDrawer();
    await user.click(await revealButton());
    const toggle = await screen.findByRole('button', { name: /^System/ });

    await user.click(screen.getByRole('button', { name: 'Copy system message' }));
    expect(writeText).toHaveBeenCalledWith('You are a security engineer.');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('You are a security engineer.')).not.toBeInTheDocument();
  });

  it('pretty-prints JSON inside a PTK_DATA block and switches back to the raw text', async () => {
    const raw = '[[PTK_DATA abc]]\n{"endpoint":"/api/users","params":["id","role"]}\n[[END_PTK_DATA abc]]';
    api.revealPayload.mockResolvedValue(reveal({ messages: [{ role: 'user', content: raw }] }));
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await revealButton());
    const pre = () => screen.getByTestId('llm-payload').querySelector('pre')!;
    await screen.findByTestId('llm-payload');

    expect(pre().textContent).toContain('"endpoint": "/api/users",\n');
    expect(pre().textContent).toContain('[[PTK_DATA abc]]');
    await user.click(screen.getByRole('button', { name: 'Raw' }));
    expect(pre().textContent).toBe(raw);
  });

  it('searches the text, counts the matches and re-opens a collapsed card that has one', async () => {
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await revealButton());
    await user.click(await screen.findByRole('button', { name: /^System/ }));

    await user.type(screen.getByRole('searchbox', { name: 'Search the prompt' }), 'security');
    expect(screen.getByText('1 of 1')).toBeInTheDocument();
    expect(screen.getByTestId('llm-payload').querySelector('mark')).toHaveTextContent('security');
    // Arrows typed in the search box move the cursor, not the call.
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('searchbox')).toHaveValue('security');
  });

  it('shows temperature, max tokens, stop reason, ids, attempt and error, each copyable', async () => {
    api.getTrace.mockResolvedValue(
      trace({ spans: [span({ status: 'error', error_type: 'throttled', error_message: 'Too many requests', attempt: 3 })] }),
    );
    api.revealPayload.mockResolvedValue(reveal({
      call_options: { temperature: 0.3, max_tokens: 4096, stop_reason: 'end_turn', org_id: 'org_1', user_id: 'usr_1', scan_id: 'scan_1' },
    }));
    const user = userEvent.setup();
    renderDrawer();
    expect(await screen.findByRole('alert')).toHaveTextContent('throttledToo many requests');
    await user.click(await revealButton());
    await screen.findByTestId('llm-payload');
    await openTab(user, /Details/);

    const text = screen.getByRole('tabpanel').textContent ?? '';
    for (const expected of ['Temperature0.3', 'Max tokens4096', 'Stop reasonend_turn', 'Attempt3', 'StatusError',
      'Error typethrottled', 'ErrorToo many requests', 'Organization IDorg_1', 'User IDusr_1', 'Scan IDscan_1', `Span ID${SPAN}`]) {
      expect(text).toContain(expected);
    }
    for (const label of ['Temperature', 'Organization ID', 'User ID', 'Scan ID', 'Span ID', 'Expires']) {
      expect(screen.getByRole('button', { name: `Copy ${label}` })).toBeInTheDocument();
    }
  });

  it('says why there is no response for a failed call', async () => {
    api.getTrace.mockResolvedValue(trace({ spans: [span({ status: 'error', error_type: 'PermissionError' })] }));
    api.revealPayload.mockResolvedValue(reveal({ response: null }));
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await revealButton());
    await screen.findByTestId('llm-payload');
    await openTab(user, /Response/);
    expect(screen.getByText('No response was stored: the call failed (PermissionError) before one was returned.')).toBeInTheDocument();
  });

  it('says the call options were not captured for a call stored before they existed', async () => {
    api.revealPayload.mockResolvedValue(reveal({ call_options: null }));
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await revealButton());
    await screen.findByTestId('llm-payload');
    await openTab(user, /Details/);

    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveTextContent('were not captured for this call');
    expect(panel).toHaveTextContent('Attempt1');
    expect(within(panel).queryByText('Temperature')).not.toBeInTheDocument(); // no label, only the note
  });

  it('shows "Not priced" with an explanation, never "unpriced"', async () => {
    api.getTrace.mockResolvedValue(trace({ spans: [span({ estimated_cost_usd: null, cost_status: 'unpriced' })] }));
    renderDrawer();
    await screen.findByText('Total cost');
    expect(screen.getByRole('tooltip')).toHaveTextContent('No price is configured');
    expect(screen.getByRole('dialog').textContent).not.toMatch(/unpriced/i);
  });

  it('shows the recorded latency when the span stamps only cover the write', async () => {
    api.getTrace.mockResolvedValue(trace({ spans: [span({ ended_at: '2026-01-02T10:00:00.011Z', latency_ms: 1590 })] }));
    renderDrawer();
    expect(await screen.findByText('Total latency')).toBeInTheDocument();
    expect(screen.queryByText('11 ms')).not.toBeInTheDocument();
    expect(screen.getAllByText('1.59 s')).toHaveLength(2); // the card and the attempt
  });

  it('marks truncation clearly, including messages that were not stored', async () => {
    api.revealPayload.mockResolvedValue(
      reveal({ prompt_truncated: true, prompt_chars: 20000, prompt_omitted_messages: 2, response_truncated: true, response_chars: 15000 }),
    );
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await revealButton());
    expect(await screen.findByRole('note')).toHaveTextContent('20,000 characters');
    expect(screen.getByRole('note')).toHaveTextContent('2 later messages not stored');
    await openTab(user, /Response/);
    expect(screen.getByRole('note')).toHaveTextContent('15,000 characters');
  });

  it('renders content as inert text: markup, scripts and URLs never become elements or links', async () => {
    api.revealPayload.mockResolvedValue(
      reveal({
        messages: [{ role: 'user', content: '<script>window.__pwned=1</script><img src=x onerror="window.__pwned=1"><b>bold</b> https://evil.example/x [link](https://evil.example)' }],
        response: '<iframe src="https://evil.example"></iframe>**md**',
      }),
    );
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await revealButton());
    const payload = await screen.findByTestId('llm-payload');

    const inert = () => expect(payload.ownerDocument.querySelector('[role="dialog"] :is(script, img, b, iframe, a)')).toBeNull();
    inert();
    expect(payload).toHaveTextContent('<script>window.__pwned=1</script>');
    await user.type(screen.getByRole('searchbox'), 'script');
    inert();
    await openTab(user, /Response/);
    expect(screen.getByTestId('llm-payload')).toHaveTextContent('<iframe src="https://evil.example"></iframe>**md**');
    inert();
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
  });

  it('Hide discards the text, and revealing again asks the server again (and so is audited again)', async () => {
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await screen.findByRole('button', { name: 'Reveal prompt & response' }));
    await screen.findByTestId('llm-payload');

    await user.click(screen.getByRole('button', { name: /Hide prompt/ }));
    expect(screen.queryByTestId('llm-payload')).not.toBeInTheDocument();
    expect(screen.queryByText('Earlier answer')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reveal prompt & response' }));
    await screen.findByTestId('llm-payload');
    expect(api.revealPayload).toHaveBeenCalledTimes(2);
  });

  it('closing the drawer discards revealed text; opening it again starts hidden', async () => {
    const user = userEvent.setup();
    const first = renderDrawer();
    await user.click(await screen.findByRole('button', { name: 'Reveal prompt & response' }));
    await screen.findByTestId('llm-payload');
    first.unmount();

    renderDrawer();
    expect(await screen.findByRole('button', { name: 'Reveal prompt & response' })).toBeInTheDocument();
    expect(screen.queryByText('Earlier answer')).not.toBeInTheDocument();
    expect(api.revealPayload).toHaveBeenCalledTimes(1);
  });

  it('explains an expired or disabled payload (404) in plain words', async () => {
    api.revealPayload.mockRejectedValue(httpError(404));
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await screen.findByRole('button', { name: 'Reveal prompt & response' }));
    expect(await screen.findByText(/no longer available: it expired, or capture was switched off/)).toBeInTheDocument();
    expect(screen.queryByTestId('llm-payload')).not.toBeInTheDocument();
  });

  it('shows a plain sentence when the server refuses (503 = audit could not be written) and never shows content', async () => {
    api.revealPayload.mockRejectedValue(httpError(503));
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await screen.findByRole('button', { name: 'Reveal prompt & response' }));
    expect(await screen.findByText('The service is temporarily unavailable. Try again shortly.')).toBeInTheDocument();
    expect(screen.queryByText('Earlier answer')).not.toBeInTheDocument();
  });

  it('does not request anything for a malformed span id', async () => {
    api.getTrace.mockResolvedValue(trace({ spans: [span({ span_id: 'not-hex' })], payloads: [{ span_id: 'not-hex', expires_at: '2026-01-09T10:00:00.000Z' }] }));
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await revealButton());
    await waitFor(() => expect(screen.getByText(/Could not reveal/)).toBeInTheDocument());
    expect(api.revealPayload).not.toHaveBeenCalled();
  });

  it('discards revealed text when the attempt or the call changes', async () => {
    const NEXT = 'f'.repeat(32);
    const onNavigate = vi.fn();
    const user = userEvent.setup();
    const view = renderDrawer({ traceIds: [TRACE, NEXT], onNavigate });
    await user.click(await revealButton());
    await screen.findByTestId('llm-payload');

    await user.click(screen.getByRole('button', { name: /Attempt 2/ }));
    await user.click(screen.getByRole('button', { name: /Attempt 1/ }));
    expect(screen.queryByTestId('llm-payload')).not.toBeInTheDocument();

    await user.click(await revealButton());
    await screen.findByTestId('llm-payload');
    screen.getByRole('dialog').focus();
    await user.keyboard('{ArrowLeft}'); // already on the first call
    expect(onNavigate).not.toHaveBeenCalled();
    await user.keyboard('{ArrowRight}');
    expect(onNavigate).toHaveBeenCalledWith(NEXT);

    view.update({ traceId: NEXT, traceIds: [TRACE, NEXT] });
    view.update({ traceId: TRACE, traceIds: [TRACE, NEXT] });
    await revealButton();
    expect(screen.queryByTestId('llm-payload')).not.toBeInTheDocument();
    expect(screen.queryByText('Earlier answer')).not.toBeInTheDocument();
  });
});

describe('LLM payload formatting', () => {
  it('re-indents by whitespace only, so large numbers and duplicate keys survive', () => {
    const source = '{"id":12345678901234567890,"a":1,"a":2,"note":"x, {y}: z"}';
    const [segment] = formatSegments(source);
    expect(segment.json).toBe(true);
    expect(segment.text).toContain('"id": 12345678901234567890,');
    expect(segment.text).toContain('"note": "x, {y}: z"');
    expect(segment.text.match(/"a": /g)).toHaveLength(2);
  });

  it('leaves truncated or invalid JSON as it was', () => {
    const source = 'data: {"endpoint": "/api/users", "params": [REDACTED], "tail": "';
    expect(formatSegments(source).map(s => s.text).join('')).toBe(source);
  });

  it('treats the search text literally', () => {
    expect(findMatches('a.b A.B axb', 'a.b')).toEqual([0, 4]);
  });

  it('adds up attempt latencies only when the stamps cannot hold them', () => {
    expect(traceLatencyMs([span()])).toBe(1000);
    expect(traceLatencyMs([span({ latency_ms: 1590, ended_at: '2026-01-02T10:00:00.011Z' })])).toBe(1590);
  });
});
