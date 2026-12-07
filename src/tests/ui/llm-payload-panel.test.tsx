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
import { LlmTraceDrawer } from '@/app/admin/llm-observability/_components/LlmTraceDrawer';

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

function renderDrawer(onClose = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LlmTraceDrawer traceId={TRACE} trigger={null} onClose={onClose} />
    </QueryClientProvider>,
  );
}

function httpError(status: number) {
  return Object.assign(new Error(`HTTP ${status}`), { response: { status, data: {} }, isAxiosError: true });
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getTrace.mockResolvedValue(trace());
  api.revealPayload.mockResolvedValue(reveal());
});

describe('LLM trace drawer: stored prompt and response', () => {
  it('keeps the old sentence when capture is off (and for an older server with no payload fields)', async () => {
    api.getTrace.mockResolvedValue({ trace_id: TRACE, spans: [span()] });
    renderDrawer();
    expect(await screen.findByText('No prompt, response, target or URL is stored.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reveal/i })).not.toBeInTheDocument();
  });

  it('says nothing is stored for this trace when capture is on but this trace has no payload', async () => {
    api.getTrace.mockResolvedValue(trace({ payloads: [] }));
    renderDrawer();
    expect(await screen.findByText(/No prompt or response is stored for this trace/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reveal/i })).not.toBeInTheDocument();
  });

  it('offers Reveal only on the span that has a stored payload, and requests nothing until it is clicked', async () => {
    renderDrawer();
    const buttons = await screen.findAllByRole('button', { name: 'Reveal prompt & response' });
    expect(buttons).toHaveLength(1);
    expect(screen.queryByText('You are a security engineer.')).not.toBeInTheDocument();
    expect(api.revealPayload).not.toHaveBeenCalled();
  });

  it('reveals the messages role by role, in order, then the response', async () => {
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await screen.findByRole('button', { name: 'Reveal prompt & response' }));

    await waitFor(() => expect(api.revealPayload).toHaveBeenCalledWith(TRACE, SPAN));
    expect(api.revealPayload).toHaveBeenCalledTimes(1);

    const prompt = await screen.findByRole('region', { name: 'Prompt' });
    const blocks = within(prompt).getAllByRole('listitem');
    expect(blocks.map(b => b.getAttribute('data-role'))).toEqual(['system', 'user', 'assistant']);
    expect(blocks[0]).toHaveTextContent('You are a security engineer.');
    expect(blocks[1].textContent).toContain('Target: app.example.com\napi_key = [REDACTED]');
    expect(blocks[2]).toHaveTextContent('Earlier answer');

    const response = screen.getByRole('region', { name: 'Response' });
    expect(response).toHaveTextContent('{"steps":["patch"]}');
    expect(screen.getByText('app.example.com/login')).toBeInTheDocument();
    expect(screen.queryByText(/Truncated:/)).not.toBeInTheDocument();
  });

  it('marks truncation clearly, including messages that were not stored', async () => {
    api.revealPayload.mockResolvedValue(
      reveal({ prompt_truncated: true, prompt_chars: 20000, prompt_omitted_messages: 2, response_truncated: true, response_chars: 15000 }),
    );
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await screen.findByRole('button', { name: 'Reveal prompt & response' }));
    const notes = await screen.findAllByRole('note');
    expect(notes[0]).toHaveTextContent('20,000 characters');
    expect(notes[0]).toHaveTextContent('2 later messages not stored');
    expect(notes[1]).toHaveTextContent('15,000 characters');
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
    await user.click(await screen.findByRole('button', { name: 'Reveal prompt & response' }));
    const payload = await screen.findByTestId('llm-payload');

    expect(payload.querySelector('script, img, b, iframe, a')).toBeNull();
    expect(payload).toHaveTextContent('<script>window.__pwned=1</script>');
    expect(payload).toHaveTextContent('<iframe src="https://evil.example"></iframe>**md**');
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
    for (const pre of payload.querySelectorAll('pre')) expect(getComputedStyle(pre).whiteSpace).toBe('pre-wrap');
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

  it('does not offer Reveal for a malformed span id', async () => {
    api.getTrace.mockResolvedValue(trace({ spans: [span({ span_id: 'not-hex' })], payloads: [{ span_id: 'not-hex', expires_at: '2026-01-09T10:00:00.000Z' }] }));
    const user = userEvent.setup();
    renderDrawer();
    await user.click(await screen.findByRole('button', { name: 'Reveal prompt & response' }));
    await waitFor(() => expect(screen.getByText(/Could not reveal/)).toBeInTheDocument());
    expect(api.revealPayload).not.toHaveBeenCalled();
  });
});
