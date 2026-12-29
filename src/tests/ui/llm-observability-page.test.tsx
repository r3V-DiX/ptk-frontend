import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { configure, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setReducedMotion } from './setup';
import { formatLatency, formatLocalDateTime, formatUsd } from '@/app/admin/llm-observability/_lib/chart-utils';
import type {
  LlmFeatureUsage,
  LlmModelUsage,
  LlmSpan,
  LlmSummary,
  LlmTimeseriesBucket,
} from '@/features/platform-admin/types';

// jsdom has no layout: give every chart a fixed size instead of measuring its container.
vi.mock('recharts', async importOriginal => {
  const actual = await importOriginal<typeof import('recharts')>();
  return {
    ...actual,
    ResponsiveContainer: ({ children, height }: { children: React.ReactElement<{ width: number; height: number }>; height: number }) =>
      React.cloneElement(children, { width: 800, height }),
  };
});

vi.mock('@/features/platform-admin/services/platform-admin.service', () => ({
  platformAdminAPI: {
    llmObservability: {
      getSummary: vi.fn(),
      getTimeseries: vi.fn(),
      getByModel: vi.fn(),
      getByFeature: vi.fn(),
      getSpans: vi.fn(),
      getTrace: vi.fn(),
      revealPayload: vi.fn(),
    },
  },
}));

vi.mock('@/contexts/breadcrumb-context', () => ({ useSetBreadcrumb: vi.fn() }));

import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import { platformAdminAPI } from '@/features/platform-admin/services/platform-admin.service';
import AdminLlmObservabilityPage from '@/app/admin/llm-observability/page';
import { easeOutExpo } from '@/app/admin/llm-observability/_lib/chart-utils';
import { isValidTraceId, llmErrorInfo, useLlmTrace } from '@/features/platform-admin/hooks/use-llm-observability';

const api = vi.mocked(platformAdminAPI.llmObservability);

// Rendering four Recharts charts in jsdom is slow, and the page now waits out a short request debounce.
vi.setConfig({ testTimeout: 30_000 });
configure({ asyncUtilTimeout: 5000 });

// ─── Fixtures ────────────────────────────────────────────────────────────────

const SUMMARY: LlmSummary = {
  total_calls: 1234,
  input_tokens: 1_200_000,
  output_tokens: 300_000,
  total_tokens: 1_500_000,
  estimated_cost_usd: 12.3456,
  unpriced_calls: 3,
  error_calls: 62,
  error_rate: 0.05,
  avg_latency_ms: 420,
  p95_latency_ms: 1840,
  active_models: 4,
};

function makeBuckets(count: number): LlmTimeseriesBucket[] {
  return Array.from({ length: count }, (_, i) => ({
    bucket_start: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(),
    calls: 10 + i,
    errors: i,
    input_tokens: 1000 * (i + 1),
    output_tokens: 400 * (i + 1),
    cost_usd: 0.5 * (i + 1),
  }));
}

const MODELS: LlmModelUsage[] = [
  { model: 'model-alpha', provider: 'prov-a', calls: 900, cost_usd: 9, input_tokens: 800_000, output_tokens: 200_000 },
  { model: 'model-beta', provider: 'prov-b', calls: 334, cost_usd: 3.3456, input_tokens: 400_000, output_tokens: 100_000 },
];
const FEATURES: LlmFeatureUsage[] = [
  { feature: 'feature-scan', calls: 800, cost_usd: 8 },
  { feature: 'feature-chat', calls: 434, cost_usd: 4.3456 },
];

// trace ids are 32 lowercase hex characters
const TRACE_A = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
const TRACE_B = 'b2c3d4e5f60718293a4b5c6d7e8f90a1';

function makeSpan(over: Partial<LlmSpan> = {}): LlmSpan {
  return {
    id: 'span-row-1',
    trace_id: TRACE_A,
    span_id: 's1',
    parent_span_id: null,
    started_at: '2026-01-02T10:00:00.000Z',
    ended_at: '2026-01-02T10:00:01.200Z',
    feature: 'feature-scan',
    operation_type: 'chat',
    provider: 'prov-a',
    model: 'model-alpha',
    status: 'ok',
    error_type: null,
    error_message: null,
    input_tokens: 900,
    output_tokens: 300,
    total_tokens: 1200,
    tokens_estimated: false,
    estimated_cost_usd: 0.0123,
    cost_status: 'priced',
    latency_ms: 1200,
    attempt: 1,
    ...over,
  };
}

const SPANS: LlmSpan[] = [
  makeSpan({ tokens_estimated: true }),
  makeSpan({
    id: 'span-row-2',
    trace_id: TRACE_B,
    started_at: '2026-01-02T09:00:00.000Z',
    estimated_cost_usd: null,
    cost_status: 'unpriced',
    status: 'error',
    latency_ms: 80,
    operation_type: 'embedding',
  }),
];

interface Seed {
  summary?: LlmSummary;
  buckets?: LlmTimeseriesBucket[];
  models?: LlmModelUsage[];
  features?: LlmFeatureUsage[];
  spans?: LlmSpan[];
  total?: number;
}

function seed({ summary = SUMMARY, buckets = makeBuckets(5), models = MODELS, features = FEATURES, spans = SPANS, total = spans.length }: Seed = {}) {
  api.getSummary.mockResolvedValue(summary);
  api.getTimeseries.mockResolvedValue({ buckets });
  api.getByModel.mockResolvedValue({ items: models });
  api.getByFeature.mockResolvedValue({ items: features });
  api.getSpans.mockImplementation(async p => ({ items: spans, total, limit: 25, offset: p?.offset ?? 0 }));
  api.getTrace.mockResolvedValue({
    trace_id: TRACE_A,
    spans: [
      makeSpan({
        id: 't1',
        attempt: 1,
        status: 'error',
        error_type: 'RateLimitError',
        error_message: 'Too many <b>requests</b>',
        latency_ms: 300,
        started_at: '2026-01-02T10:00:00.000Z',
        ended_at: '2026-01-02T10:00:00.300Z',
        org_id: 'org-1234',
      }),
      makeSpan({
        id: 't2',
        attempt: 2,
        started_at: '2026-01-02T10:00:00.500Z',
        ended_at: '2026-01-02T10:00:01.500Z',
        latency_ms: 1000,
        estimated_cost_usd: null,
        cost_status: 'unpriced',
      }),
    ],
  });
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AdminLlmObservabilityPage />
    </QueryClientProvider>,
  );
}

/** Makes `(min-width)` / `(max-width)` media queries (and so useBreakpoint) follow a chosen viewport. */
function setViewport(width: number) {
  window.matchMedia = ((query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query);
    const max = /max-width:\s*(\d+)px/.exec(query);
    const matches = query.includes('prefers-reduced-motion')
      ? true
      : (min ? width >= Number(min[1]) : true) && (max ? width <= Number(max[1]) : true);
    return {
      matches,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    } as MediaQueryList;
  }) as typeof window.matchMedia;
}

const footer = () => screen.getByText((_, el) => el?.tagName === 'SPAN' && /^Showing .+ of .+$/.test(el.textContent ?? '') && !el.parentElement?.matches('span'));
const callArgs = (fn: { mock: { calls: unknown[][] } }) => fn.mock.calls.at(-1)?.[0] as Record<string, unknown>;
const windowMs = (p: Record<string, unknown>) => Date.parse(String(p.to)) - Date.parse(String(p.from));
const DAY = 86_400_000;

beforeEach(() => {
  setReducedMotion(true);
  setViewport(1280);
  Object.values(api).forEach(fn => fn.mockReset());
  seed();
});

// ─── States ──────────────────────────────────────────────────────────────────

describe('LLM observability page: states', () => {
  it('shows skeletons and disables the controls while loading', () => {
    const pending = () => new Promise<never>(() => undefined);
    api.getSummary.mockReturnValue(pending());
    api.getTimeseries.mockReturnValue(pending());
    api.getByModel.mockReturnValue(pending());
    api.getByFeature.mockReturnValue(pending());
    api.getSpans.mockReturnValue(pending());
    const { container } = renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'LLM Observability' })).toBeInTheDocument();
    expect(container.querySelectorAll('[aria-busy="true"]').length).toBeGreaterThanOrEqual(2);
    expect(container.querySelectorAll('.llm-skel').length).toBeGreaterThan(5);
    expect(screen.getByRole('status')).toHaveTextContent('Loading LLM observability data');
    for (const name of ['Filter by model', 'Filter by feature', 'Filter by operation', 'Filter by status']) {
      expect(screen.getByRole('combobox', { name })).toBeDisabled();
    }
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeDisabled();
    for (const name of ['24h', '7 days', '30 days', '90 days', 'Hour', 'Day']) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
  });

  it('shows the empty state and zero-data chart placeholders when nothing was recorded', async () => {
    seed({ buckets: [], models: [], features: [], spans: [], total: 0 });
    renderPage();
    expect(await screen.findByText('No LLM calls in this range')).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText('No data in range')).toHaveLength(4));
    expect(screen.getAllByTestId('chart-placeholder')).toHaveLength(4);
  });

  it('shows an error banner with retry per section and recovers on retry', async () => {
    const failure = new Error('endpoint not live');
    Object.values(api).forEach(fn => fn.mockRejectedValue(failure));
    renderPage();
    // 4 chart cards (two share the timeseries query) + spans: compact banners
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(5));
    // the five KPI cards stay as shells with an inline Retry, not one big banner
    expect(await screen.findAllByText('Failed to load')).toHaveLength(5);
    for (const label of ['Total calls', 'Total tokens', 'Estimated cost', 'Error rate', 'P95 latency']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getAllByText('—')).toHaveLength(5);

    api.getSummary.mockResolvedValue(SUMMARY);
    await userEvent.setup().click(screen.getAllByRole('button', { name: 'Retry' })[0]);
    expect(await screen.findByText('1,234')).toBeInTheDocument();
    expect(screen.queryAllByText('Failed to load')).toHaveLength(0);
    expect(screen.getAllByRole('alert')).toHaveLength(5);
  });
});

// ─── Populated ───────────────────────────────────────────────────────────────

describe('LLM observability page: populated', () => {
  it('renders every KPI from the summary fields', async () => {
    renderPage();
    expect(await screen.findByText('1,234')).toBeInTheDocument();
    expect(screen.getByText('4 active models')).toBeInTheDocument();
    expect(screen.getByText('1.5M')).toBeInTheDocument();
    expect(screen.getByText('1.2M in / 300K out')).toBeInTheDocument();
    expect(screen.getByText('$12.35')).toBeInTheDocument();
    expect(screen.getByText('priced only · +3 unpriced')).toBeInTheDocument();
    expect(screen.getByText('5.0%')).toBeInTheDocument();
    expect(screen.getByText('62 failed')).toBeInTheDocument();
    expect(screen.getByText('1.84 s')).toBeInTheDocument();
    expect(screen.getByText('avg 420 ms')).toBeInTheDocument();
  });

  it('renders Unpriced (not $0.00) when all calls are unpriced, and $0.00 for genuine zero cost', async () => {
    seed({
      summary: { ...SUMMARY, total_calls: 10, estimated_cost_usd: null, unpriced_calls: 10 },
      models: [{ model: 'unknown-future-model', provider: 'bedrock', calls: 10, cost_usd: null, unpriced_calls: 10, input_tokens: 1000, output_tokens: 500 }],
      features: [{ feature: 'briefing', calls: 10, cost_usd: null, unpriced_calls: 10 }],
    });
    const { unmount } = renderPage();
    expect(await screen.findByText('Unpriced')).toBeInTheDocument();
    expect(screen.getByText('10 unpriced (all)')).toBeInTheDocument();
    const costCard = screen.getByText('Estimated cost').closest('.llm-card') as HTMLElement;
    expect(within(costCard).queryByText('$0.00')).not.toBeInTheDocument();
    const modelChart = await screen.findByRole('img', { name: 'Calls and cost by model' });
    expect(modelChart.parentElement).toHaveTextContent('unknown-future-model 10 calls, Unpriced');
    unmount();

    seed({
      summary: { ...SUMMARY, total_calls: 2, estimated_cost_usd: 0, unpriced_calls: 0 },
    });
    renderPage();
    expect(await screen.findByText('0 unpriced')).toBeInTheDocument();
    const zeroCard = screen.getByText('Estimated cost').closest('.llm-card') as HTMLElement;
    expect(within(zeroCard).getByText('$0.00')).toBeInTheDocument();
  });

  it('renders the four charts and the spans table', async () => {
    renderPage();
    for (const name of ['Calls and errors over time', 'Cost and tokens over time', 'Calls and cost by model', 'Calls and cost by feature']) {
      expect(await screen.findByRole('img', { name })).toBeInTheDocument();
    }
    expect(screen.queryAllByTestId('chart-placeholder')).toHaveLength(0);

    const table = await screen.findByRole('table');
    const columnHeaders = within(table).getAllByRole('columnheader').map(th => th.textContent?.trim());
    expect(columnHeaders).toEqual(['Time', 'Feature', 'Operation', 'Model / Provider', 'Tokens', 'Cost', 'Latency', 'Status', 'Trace ID']);
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    const [estimated, failed] = rows;
    expect(within(estimated).getByText('~1,200')).toBeInTheDocument();
    expect(within(estimated).getByText('~900 / ~300')).toBeInTheDocument();
    expect(within(estimated).getByText('$0.0123')).toBeInTheDocument();
    expect(within(estimated).getByText(formatLocalDateTime('2026-01-02T10:00:00.000Z'))).toBeInTheDocument();
    expect(within(failed).getByText('unpriced')).toBeInTheDocument();
    expect(within(failed).getByText('Error')).toBeInTheDocument();
    expect(within(failed).getByText('80 ms')).toBeInTheDocument();
    expect(within(failed).getByText('1,200')).toBeInTheDocument();
  });

  it('paginates 25 per page', async () => {
    seed({ total: 60 });
    renderPage();
    await waitFor(() => expect(footer()).toHaveTextContent('Showing 1–2 of 60'));
    expect(callArgs(api.getSpans)).toMatchObject({ limit: 25, offset: 0 });
    const user = userEvent.setup();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(callArgs(api.getSpans)).toMatchObject({ limit: 25, offset: 25 }));
    await waitFor(() => expect(footer()).toHaveTextContent('Showing 26–27 of 60'));
  });

  it('has four labelled filters that go to the spans endpoint and return to the first page', async () => {
    seed({ total: 60 });
    renderPage();
    const user = userEvent.setup();
    await waitFor(() => expect(footer()).toHaveTextContent('Showing 1–2 of 60'));
    for (const [name, all] of [['Filter by model', 'All models'], ['Filter by feature', 'All features'], ['Filter by operation', 'All operations'], ['Filter by status', 'All statuses']]) {
      const select = screen.getByRole('combobox', { name });
      expect(select).toBeEnabled();
      expect(within(select).getByRole('option', { name: all })).toBeInTheDocument();
    }
    // option labels keep their real casing
    expect(within(screen.getByRole('combobox', { name: 'Filter by model' })).getByRole('option', { name: 'model-beta' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await waitFor(() => expect(footer()).toHaveTextContent('Showing 26–27 of 60'));

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by status' }), 'error');
    await waitFor(() => expect(callArgs(api.getSpans)).toMatchObject({ status: 'error', offset: 0 }));

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by model' }), 'model-beta');
    await waitFor(() => expect(callArgs(api.getSpans)).toMatchObject({ model: 'model-beta', status: 'error' }));
    // charts and KPIs are not narrowed by the table filters
    expect(callArgs(api.getSummary)).not.toHaveProperty('model');
  });

  it('hides the footer, with no stray count, when there are no rows', async () => {
    seed({ spans: [], total: 0 });
    renderPage();
    expect(await screen.findByText('No LLM calls in this range')).toBeInTheDocument();
    expect(screen.queryByText(/Showing/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next page' })).not.toBeInTheDocument();
    const region = screen.getByRole('region', { name: 'LLM calls' });
    expect(region.textContent).not.toMatch(/(^|\s)0(\s|$)/);
  });

  it('sets the breadcrumb label for the page', async () => {
    renderPage();
    await screen.findByText('1,234');
    expect(useSetBreadcrumb).toHaveBeenCalledWith('llm-observability', 'LLM Observability');
  });

  it('toggles a chart series from its legend button', async () => {
    renderPage();
    const user = userEvent.setup();
    const errors = (await screen.findAllByRole('button', { name: 'Errors' }))[0];
    expect(errors).toHaveAttribute('aria-pressed', 'true');
    await user.click(errors);
    expect(errors).toHaveAttribute('aria-pressed', 'false');
    await user.click(errors);
    expect(errors).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('LLM observability page: motion', () => {
  it('counts the KPI numbers up from zero when motion is allowed', async () => {
    setReducedMotion(false);
    renderPage();
    await waitFor(() => expect(screen.getAllByText('0').length).toBeGreaterThan(0));
    expect(await screen.findByText('1,234', {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it('eases from 0 to 1 and never goes negative for an early frame timestamp', () => {
    // the first rAF timestamp can precede the effect's start time, giving t < 0
    expect(easeOutExpo(-0.55)).toBe(0);
    expect(easeOutExpo(0)).toBe(0);
    expect(easeOutExpo(0.5)).toBeGreaterThan(0.9);
    expect(easeOutExpo(1)).toBe(1);
    expect(easeOutExpo(2)).toBe(1);
  });

  it('shows the final KPI values at once under reduced motion', async () => {
    setReducedMotion(true);
    renderPage();
    expect(await screen.findByText('1,234')).toBeInTheDocument();
    expect(screen.getByText('$12.35')).toBeInTheDocument();
  });

  it('plays the underline sweep when a refresh changes a KPI, and not on the first load', async () => {
    setReducedMotion(true);
    let now = Date.parse('2026-02-01T00:00:00Z');
    vi.spyOn(Date, 'now').mockImplementation(() => (now += 60_000));
    const { container } = renderPage();
    await screen.findByText('1,234');
    expect(container.querySelector('.llm-sweep')).toBeNull();

    api.getSummary.mockResolvedValue({ ...SUMMARY, total_calls: 2000 });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByText('2,000')).toBeInTheDocument();
    expect(container.querySelectorAll('.llm-sweep')).toHaveLength(1);
  });
});

// ─── Charts with 0 / 1 point ─────────────────────────────────────────────────

describe('LLM observability page: sparse charts', () => {
  it('keeps axes and shows a labelled dashed placeholder on the line chart for a single time bucket', async () => {
    seed({ buckets: makeBuckets(1) });
    const { container } = renderPage();
    await waitFor(() => expect(screen.getAllByText('Only 1 data point')).toHaveLength(1));
    const placeholders = screen.getAllByTestId('chart-placeholder');
    expect(placeholders).toHaveLength(1);
    expect(placeholders[0].querySelector('line')).toHaveAttribute('stroke-dasharray');
    // axes still render
    expect(container.querySelectorAll('.recharts-xAxis').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.recharts-yAxis').length).toBeGreaterThan(0);
  });

  it('draws a single model or feature as a bar, with no placeholder hiding behind it', async () => {
    seed({ models: MODELS.slice(0, 1), features: FEATURES.slice(0, 1) });
    const { container } = renderPage();
    await screen.findByRole('img', { name: 'Calls and cost by model' });
    expect(screen.queryAllByTestId('chart-placeholder')).toHaveLength(0);
    expect(container.querySelectorAll('.llm-bar').length).toBeGreaterThan(0);
  });

  it('shows the placeholder on every chart when there is no data at all', async () => {
    seed({ buckets: [], models: [], features: [] });
    renderPage();
    await waitFor(() => expect(screen.getAllByText('No data in range')).toHaveLength(4));
    expect(screen.getAllByTestId('chart-placeholder')).toHaveLength(4);
  });

  it('labels time axes as UTC', async () => {
    renderPage();
    await screen.findByRole('img', { name: 'Calls and errors over time' });
    expect(screen.getAllByText('UTC')).toHaveLength(2);
  });
});

// ─── One range feeds everything ──────────────────────────────────────────────

describe('LLM observability page: range', () => {
  it('defaults to 7 days with daily buckets and sends the same window to every query', async () => {
    renderPage();
    await screen.findByText('1,234');
    expect(screen.getByRole('button', { name: '7 days' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Day' })).toHaveAttribute('aria-pressed', 'true');
    const summary = callArgs(api.getSummary);
    expect(windowMs(summary)).toBe(7 * DAY);
    for (const fn of [api.getTimeseries, api.getByModel, api.getByFeature, api.getSpans]) {
      const args = callArgs(fn);
      expect(args.from).toBe(summary.from);
      expect(args.to).toBe(summary.to);
    }
    expect(callArgs(api.getTimeseries)).toMatchObject({ bucket: 'day' });
  });

  it('re-queries the spans table (and everything else) when the range changes', async () => {
    renderPage();
    const user = userEvent.setup();
    await screen.findByText('1,234');

    await user.click(screen.getByRole('button', { name: '30 days' }));
    await waitFor(() => expect(windowMs(callArgs(api.getSpans))).toBe(30 * DAY));
    for (const fn of [api.getSummary, api.getTimeseries, api.getByModel, api.getByFeature]) {
      expect(windowMs(callArgs(fn))).toBe(30 * DAY);
    }
    expect(callArgs(api.getSpans)).toMatchObject({ offset: 0 });
    expect(callArgs(api.getTimeseries)).toMatchObject({ bucket: 'day' });
    expect(screen.getByRole('button', { name: 'Hour' })).toBeDisabled();

    await waitFor(() => expect(screen.getByRole('button', { name: '24h' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: '24h' }));
    await waitFor(() => expect(callArgs(api.getTimeseries)).toMatchObject({ bucket: 'hour' }));
    expect(windowMs(callArgs(api.getSpans))).toBe(DAY);
    expect(screen.getByRole('button', { name: 'Hour' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('refresh moves the window to now and reloads every section', async () => {
    let now = Date.parse('2026-02-01T00:00:00Z');
    vi.spyOn(Date, 'now').mockImplementation(() => (now += 60_000));
    renderPage();
    await screen.findByText('1,234');
    const before = Object.values(api).filter(fn => fn !== api.getTrace && fn !== api.revealPayload).map(fn => fn.mock.calls.length);
    const previousTo = callArgs(api.getSummary).to;

    await waitFor(() => expect(screen.getByRole('button', { name: 'Refresh' })).toBeEnabled());
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => {
      const after = Object.values(api).filter(fn => fn !== api.getTrace && fn !== api.revealPayload).map(fn => fn.mock.calls.length);
      after.forEach((n, i) => expect(n).toBe(before[i] + 1));
    });
    expect(callArgs(api.getSummary).to).not.toBe(previousTo);
  });
});

// ─── Trace drawer ────────────────────────────────────────────────────────────

describe('LLM observability page: trace popup', () => {
  it('opens from a row, shows the trace timeline, and closes with Escape', async () => {
    renderPage();
    const user = userEvent.setup();
    const table = await screen.findByRole('table');
    await user.click(within(table).getAllByRole('row')[1]);

    await waitFor(() => expect(api.getTrace).toHaveBeenCalledWith(TRACE_A));
    expect(await screen.findByText('Total latency')).toBeInTheDocument();
    expect(screen.getByText('Total cost')).toBeInTheDocument();
    expect(screen.getByRole('dialog').textContent).toContain('$0.0123 + 1 Not priced');
    expect(screen.getByRole('button', { name: /Attempt 1/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Attempt 2/ })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('RateLimitError');
    expect(screen.getByText('No prompt, response, target or URL is stored.')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Details' }));
    expect(screen.getByText('Organization ID')).toBeInTheDocument();
    expect(screen.getByText('org-1234')).toBeInTheDocument();
    expect(screen.queryByText('Scan ID')).not.toBeInTheDocument();

    // error text is rendered as plain text, never as markup
    const message = within(screen.getByRole('alert')).getByText('Too many <b>requests</b>');
    expect(message.querySelector('b')).toBeNull();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByText('Total latency')).not.toBeInTheDocument());
  });

  it('opens from the keyboard-focusable trace button', async () => {
    renderPage();
    const user = userEvent.setup();
    const open = await screen.findByRole('button', { name: `Open trace ${TRACE_B}` });
    open.focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(api.getTrace).toHaveBeenCalledWith(TRACE_B));
  });

  it('is a modal dialog: focus moves in, Tab is trapped, backdrop and Escape close, focus returns to the row', async () => {
    const { container } = renderPage();
    const user = userEvent.setup();
    const opener = await screen.findByRole('button', { name: `Open trace ${TRACE_A}` });
    const row = opener.closest('tr') as HTMLElement;
    expect(row).not.toHaveAttribute('data-selected');

    await user.click(opener);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleName('Trace');
    await waitFor(() => expect(dialog).toHaveFocus());
    expect(row).toHaveAttribute('data-selected', 'true');

    // Tab and Shift+Tab never leave the dialog
    await screen.findByText('Total latency');
    for (let i = 0; i < 4; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    await user.tab({ shift: true });
    expect(dialog.contains(document.activeElement)).toBe(true);

    // backdrop click closes and gives focus back to the clicked row's trace button
    await user.click(container.ownerDocument.querySelector('.llm-backdrop') as HTMLElement);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
    expect(row).not.toHaveAttribute('data-selected');

    // the close button and Escape also return focus
    await user.click(opener);
    await user.click(await screen.findByRole('button', { name: 'Close trace' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
    await user.click(opener);
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });

  it('shows a retryable error when the trace cannot be loaded', async () => {
    api.getTrace.mockRejectedValue(new Error('trace missing'));
    renderPage();
    const user = userEvent.setup();
    const table = await screen.findByRole('table');
    await user.click(within(table).getAllByRole('row')[1]);
    expect(await screen.findByText('Trace failed to load')).toBeInTheDocument();
    expect(screen.getByText('trace missing')).toBeInTheDocument();
  });
});

// ─── Narrow screens ──────────────────────────────────────────────────────────

describe('LLM observability page: 358px', () => {
  it('uses compact charts and keeps the table inside its own scroll box', async () => {
    setViewport(358);
    window.innerWidth = 358;
    const { container } = renderPage();
    await screen.findByText('1,234');

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    await waitFor(() => {
      const heights = [...container.querySelectorAll('.recharts-wrapper > svg.recharts-surface')].map(s => s.getAttribute('height'));
      expect(heights).toHaveLength(4);
      expect(heights.every(h => h === '240')).toBe(true);
    });

    const table = await screen.findByRole('table');
    expect(table.className).toContain('min-w-[980px]');
    expect(table.parentElement?.className).toContain('overflow-x-auto');
    expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument();
  });

  it('uses full-height charts on desktop', async () => {
    const { container } = renderPage();
    await screen.findByText('1,234');
    await waitFor(() => {
      const heights = [...container.querySelectorAll('.recharts-wrapper > svg.recharts-surface')].map(s => s.getAttribute('height'));
      expect(heights.every(h => h === '300')).toBe(true);
    });
  });
});

// ─── Security ────────────────────────────────────────────────────────────────

/** Shape ptkClient rejects with: the normalised ErrorResponse, plus `retryAfter` captured from the header. */
const httpError = (status: number, extra: Record<string, unknown> = {}) => ({
  success: false,
  data: null,
  message: 'Backend says: <b>raw</b>',
  error: { code: 'X', detail: 'Backend says: <b>raw</b>', status_code: status },
  meta: { request_id: null },
  ...extra,
});

function failEverything(error: unknown) {
  api.getSummary.mockRejectedValue(error);
  api.getTimeseries.mockRejectedValue(error);
  api.getByModel.mockRejectedValue(error);
  api.getByFeature.mockRejectedValue(error);
  api.getSpans.mockRejectedValue(error);
}

const rangeButtons = () => ['24h', '7 days', '30 days', '90 days'].map(n => screen.getByRole('button', { name: n }));
const allCalls = () => [api.getSummary, api.getTimeseries, api.getByModel, api.getByFeature, api.getSpans].map(f => f.mock.calls.length);

describe('LLM observability page: security', () => {
  it('shows API text as plain text, never as markup', async () => {
    const hostile = '<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>';
    seed({
      spans: [makeSpan({ model: hostile, feature: '<b>bold</b>', provider: '<i>p</i>', operation_type: '<u>op</u>' })],
    });
    api.getTrace.mockResolvedValue({
      trace_id: TRACE_A,
      spans: [makeSpan({ status: 'error', error_type: '<b>T</b>', error_message: hostile, org_id: '<img src=y>', scan_id: '<svg onload=1>' })],
    });
    const { container } = renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: `Open trace ${TRACE_A}` }));

    // the hostile string is visible verbatim as text (table cell and drawer message)
    expect((await screen.findAllByText(hostile)).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('<b>bold</b>')).toBeInTheDocument();
    expect(screen.getByText('<b>T</b>')).toBeInTheDocument();
    // and none of it became an element
    expect(document.querySelector('img, script, svg[onload], b, i, u')).toBeNull();
    expect(container.innerHTML).not.toContain('<img');
    expect((window as unknown as { __xss?: number }).__xss).toBeUndefined();
  });

  it('renders the backend error text as plain text too', async () => {
    failEverything(httpError(500));
    renderPage();
    expect((await screen.findAllByText(/Backend says: <b>raw<\/b>/)).length).toBeGreaterThan(0);
    expect(document.querySelector('b')).toBeNull();
  });

  it.each([
    ['', false],
    ['abc', false],
    ['a1b2c3d4e5f60718293a4b5c6d7e8f9', false], // 31 chars
    ['a1b2c3d4e5f60718293a4b5c6d7e8f900', false], // 33 chars
    ['A1B2C3D4E5F60718293A4B5C6D7E8F90', false], // upper case
    ['a1b2c3d4e5f60718293a4b5c6d7e8f9g', false], // non-hex
    ['../admin/users?x=1', false],
    ['a1b2c3d4e5f60718293a4b5c6d7e8f90\n', false], // trailing newline
    [TRACE_A, true],
  ])('validates trace id %j -> %s', (id, ok) => {
    expect(isValidTraceId(id)).toBe(ok);
  });

  it('never calls the trace endpoint for an invalid trace id', async () => {
    const bad = ['../../admin/users', 'TRACE-UPPER', 'a1b2c3d4e5f60718293a4b5c6d7e8f9', `${TRACE_A}0`];
    seed({ spans: [makeSpan({ id: 'ok-1' }), ...bad.map((trace_id, i) => makeSpan({ id: `bad-${i}`, trace_id }))] });
    renderPage();
    const user = userEvent.setup();
    const table = await screen.findByRole('table');
    // only the valid row has a trace button
    expect(screen.getAllByRole('button', { name: /^Open trace / })).toHaveLength(1);
    const rows = within(table).getAllByRole('row');
    for (const row of rows.slice(2)) await user.click(row);
    expect(api.getTrace).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: 'Trace' })).not.toBeInTheDocument();
    // the valid one still works
    await user.click(screen.getByRole('button', { name: `Open trace ${TRACE_A}` }));
    await waitFor(() => expect(api.getTrace).toHaveBeenCalledWith(TRACE_A));
    expect(api.getTrace).toHaveBeenCalledTimes(1);
  });

  it('the trace hook stays idle for an invalid id', async () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useLlmTrace('../x'), { wrapper });
    await new Promise(r => setTimeout(r, 50));
    expect(result.current.fetchStatus).toBe('idle');
    expect(api.getTrace).not.toHaveBeenCalled();
  });

  it('sends filters and dates only as request parameters', async () => {
    renderPage();
    await screen.findByText('1,234');
    const args = callArgs(api.getSpans);
    // undefined filters are dropped from the query string by the client
    expect(Object.keys(args).filter(k => args[k] !== undefined).sort()).toEqual(['from', 'limit', 'offset', 'to']);
    expect(String(args.from)).toMatch(/^\d{4}-\d\d-\d\dT/);
    // nothing from this page is stored in the browser
    for (const store of [globalThis.localStorage, globalThis.sessionStorage]) {
      if (typeof store?.length === 'number') expect(store.length).toBe(0);
    }
  });

  it('explains a 429 with the Retry-After wait, pauses every control, and never retries by itself', async () => {
    failEverything(httpError(429, { retryAfter: 3 }));
    renderPage();
    const banners = await screen.findAllByText('Too many requests. Try again in 3 s.');
    expect(banners).toHaveLength(5); // four chart cards (two share a query) + the table
    expect(screen.getAllByText('Try again in 3 s')).toHaveLength(5); // KPI shells
    expect(screen.queryByText(/Backend says/)).not.toBeInTheDocument();

    // paused: no Retry anywhere, and every control is disabled
    expect(screen.queryAllByRole('button', { name: /Retry/ })).toHaveLength(0);
    for (const b of rangeButtons()) expect(b).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeDisabled();
    for (const name of ['Filter by model', 'Filter by feature', 'Filter by operation', 'Filter by status']) {
      expect(screen.getByRole('combobox', { name })).toBeDisabled();
    }

    // still exactly one request each, after the countdown has had time to run
    await new Promise(r => setTimeout(r, 400));
    expect(allCalls()).toEqual([1, 1, 1, 1, 1]);

    // once the wait has elapsed Retry returns, but nothing is sent until the user clicks it
    await waitFor(() => expect(screen.getAllByRole('button', { name: /Retry/ }).length).toBeGreaterThan(0), { timeout: 5000 });
    expect(allCalls()).toEqual([1, 1, 1, 1, 1]);
    api.getSummary.mockResolvedValue(SUMMARY);
    await userEvent.setup().click(screen.getAllByRole('button', { name: 'Retry' })[0]);
    expect(await screen.findByText('1,234')).toBeInTheDocument();
    expect(api.getSummary).toHaveBeenCalledTimes(2);
  }, 15000);

  it('still gives a clear 429 message when no Retry-After could be read', async () => {
    failEverything(httpError(429));
    renderPage();
    expect((await screen.findAllByText('Too many requests. Wait a moment before retrying.')).length).toBe(5);
    expect(screen.getAllByText('Rate limited')).toHaveLength(5);
    expect(screen.queryAllByRole('button', { name: /Retry/ })).toHaveLength(0);
  });

  it.each([
    [401, 'Your session has expired. Sign in again to continue.', 'Session expired'],
    [403, 'You do not have permission to view LLM observability.', 'No access'],
    [503, 'The service is temporarily unavailable. Try again shortly.', 'Unavailable'],
  ])('shows a clear message for %i, with Retry on click only', async (status, message, short) => {
    failEverything(httpError(status));
    renderPage();
    expect((await screen.findAllByText(message)).length).toBe(5);
    expect(screen.getAllByText(short)).toHaveLength(5);
    expect(screen.queryByText(/Backend says/)).not.toBeInTheDocument();
    // a click is the only way to retry
    await new Promise(r => setTimeout(r, 300));
    expect(allCalls()).toEqual([1, 1, 1, 1, 1]);
    api.getSummary.mockResolvedValue(SUMMARY);
    await userEvent.setup().click(screen.getAllByRole('button', { name: 'Retry' })[0]);
    expect(await screen.findByText('1,234')).toBeInTheDocument();
    expect(api.getSummary).toHaveBeenCalledTimes(2);
  });

  it('shows a clear message in the drawer for a 403 and a 429 on the trace', async () => {
    api.getTrace.mockRejectedValueOnce(httpError(403));
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: `Open trace ${TRACE_A}` }));
    expect(await screen.findByText('You do not have permission to view LLM observability.')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    api.getTrace.mockRejectedValueOnce(httpError(429, { retryAfter: 60 }));
    await user.click(screen.getByRole('button', { name: `Open trace ${TRACE_B}` }));
    expect(await screen.findByText('Too many requests. Try again in 60 s.')).toBeInTheDocument();
    expect(within(screen.getByRole('dialog', { name: 'Trace' })).queryByRole('button', { name: /Retry/ })).not.toBeInTheDocument();
  });

  it('does not retry failed reads on its own, even when the app default would', async () => {
    failEverything(httpError(503));
    const client = new QueryClient({ defaultOptions: { queries: { retry: 3, retryDelay: 1 } } });
    render(
      <QueryClientProvider client={client}>
        <AdminLlmObservabilityPage />
      </QueryClientProvider>,
    );
    await screen.findAllByText('The service is temporarily unavailable. Try again shortly.');
    await new Promise(r => setTimeout(r, 400));
    expect(allCalls()).toEqual([1, 1, 1, 1, 1]);
  });

  it('classifies errors from any shape without throwing', () => {
    expect(llmErrorInfo(undefined).kind).toBe('other');
    expect(llmErrorInfo('boom').kind).toBe('other');
    expect(llmErrorInfo({ response: { status: 429 }, retryAfter: 7 }).retryAfter).toBe(7);
    expect(llmErrorInfo({ response: { status: 429 } }).retryAfter).toBe(10);
  });

  it('debounces rapid control changes into one set of requests, driven by one range', async () => {
    renderPage();
    await screen.findByText('1,234');
    const before = allCalls();
    // synchronous clicks: all three land inside one debounce window regardless of how slow the machine is
    fireEvent.click(screen.getByRole('button', { name: '24h' }));
    fireEvent.click(screen.getByRole('button', { name: '30 days' }));
    fireEvent.click(screen.getByRole('button', { name: '90 days' }));
    await waitFor(() => expect(allCalls().map((n, i) => n - before[i])).toEqual([1, 1, 1, 1, 1]), { timeout: 3000 });
    await new Promise(r => setTimeout(r, 500));
    // exactly one extra request per endpoint, and all five agree on the same 90-day window
    expect(allCalls().every((n, i) => n === before[i] + 1)).toBe(true);
    const windows = [api.getSummary, api.getTimeseries, api.getByModel, api.getByFeature, api.getSpans].map(f => callArgs(f));
    for (const w of windows) expect(windowMs(w)).toBeCloseTo(90 * DAY, -3);
    expect(new Set(windows.map(w => `${w.from}|${w.to}`)).size).toBe(1);
  });

  it('debounces rapid filter changes into a single spans request', async () => {
    renderPage();
    await screen.findByText('1,234');
    const spansBefore = api.getSpans.mock.calls.length;
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by status' }), { target: { value: 'error' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by model' }), { target: { value: 'model-beta' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by feature' }), { target: { value: 'feature-chat' } });
    await waitFor(() => expect(api.getSpans.mock.calls.length).toBe(spansBefore + 1));
    await new Promise(r => setTimeout(r, 500));
    expect(api.getSpans.mock.calls.length).toBe(spansBefore + 1);
    expect(callArgs(api.getSpans)).toMatchObject({ status: 'error', model: 'model-beta', feature: 'feature-chat' });
  });
});

// ─── Formatting & Micro-Cost / Sub-ms Display ────────────────────────────────

describe('LLM observability formatting utilities & span precision', () => {
  it('formats USD costs across zero, micro-cost, cent, dollar, negative, and null values', () => {
    expect(formatUsd(0)).toBe('$0.00');
    expect(formatUsd(0.0000374)).toBe('$0.0000374');
    expect(formatUsd(0.000605)).toBe('$0.000605');
    expect(formatUsd(0.0123)).toBe('$0.0123');
    expect(formatUsd(12.3456)).toBe('$12.35');
    expect(formatUsd(-0.0000374)).toBe('-$0.0000374');
    expect(formatUsd(null)).toBe('—');
    expect(formatUsd(undefined)).toBe('—');
    expect(formatUsd(Number.NaN)).toBe('—');
  });

  it('formats latencies including <1 ms for rounded positive sub-ms spans', () => {
    expect(formatLatency(0, { subMs: true })).toBe('<1 ms');
    expect(formatLatency(0)).toBe('0 ms');
    expect(formatLatency(420)).toBe('420 ms');
    expect(formatLatency(3494)).toBe('3.49 s');
    expect(formatLatency(null)).toBe('—');
  });

  it('formats timestamps in the browser local timezone with timezone abbreviation and handles invalid dates', () => {
    const iso = '2026-12-29T12:48:14.000Z';
    const spy = vi.spyOn(Date.prototype, 'toLocaleString');
    const formatted = formatLocalDateTime(iso);

    expect(spy).toHaveBeenCalledWith(undefined, expect.objectContaining({
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZoneName: 'short',
    }));
    const options = spy.mock.calls[0]?.[1] as Intl.DateTimeFormatOptions;
    expect(options.timeZone).toBeUndefined();
    expect(formatted).not.toBe(iso);
    expect(formatLocalDateTime('not-a-date')).toBe('not-a-date');
    spy.mockRestore();
  });

  it('renders micro-cost ($0.0000374) and <1 ms latency in the spans table', async () => {
    seed({
      spans: [
        makeSpan({
          id: 'span-micro',
          trace_id: TRACE_A,
          started_at: '2026-01-02T10:00:00.000Z',
          ended_at: '2026-01-02T10:00:00.001Z',
          latency_ms: 0,
          estimated_cost_usd: 0.0000374,
          cost_status: 'priced',
        }),
      ],
      total: 1,
    });
    renderPage();
    expect(await screen.findByText('$0.0000374')).toBeInTheDocument();
    expect(screen.getByText('<1 ms')).toBeInTheDocument();
  });

  it('sends server-side search and sort parameters and resets to page 0', async () => {
    renderPage();
    await screen.findByText('1,234');
    const searchInput = screen.getByRole('searchbox', { name: 'Search LLM calls' });
    fireEvent.change(searchInput, { target: { value: '  model-alpha  ' } });
    await waitFor(() => expect(callArgs(api.getSpans)).toMatchObject({ search: 'model-alpha', offset: 0 }));

    fireEvent.click(within(screen.getByRole('table')).getByRole('button', { name: 'Cost' }));
    await waitFor(() => expect(callArgs(api.getSpans)).toMatchObject({ sort_by: 'estimated_cost_usd', sort_dir: 'desc', offset: 0 }));
  });

  it('preserves the exact 9 table columns in order', async () => {
    renderPage();
    await screen.findByText('1,234');
    const headers = within(screen.getByRole('table')).getAllByRole('columnheader').map(h => h.textContent?.trim());
    expect(headers).toEqual([
      'Time',
      'Feature',
      'Operation',
      'Model / Provider',
      'Tokens',
      'Cost',
      'Latency',
      'Status',
      'Trace ID',
    ]);
  });

  it('supports advanced filters, sort presets, active filter chips, clear search, and clear all', async () => {
    renderPage();
    await screen.findByText('1,234');

    // Open Advanced Filters
    fireEvent.click(screen.getByRole('button', { name: /Advanced Filters/i }));

    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by provider' }), { target: { value: 'prov-a' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by cost status' }), { target: { value: 'priced' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Minimum cost USD' }), { target: { value: '0.01' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Maximum latency ms' }), { target: { value: '2000' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort LLM calls' }), { target: { value: 'latency_ms:asc' } });

    await waitFor(() =>
      expect(callArgs(api.getSpans)).toMatchObject({
        provider: 'prov-a',
        cost_status: 'priced',
        min_cost: 0.01,
        max_latency_ms: 2000,
        sort_by: 'latency_ms',
        sort_dir: 'asc',
        offset: 0,
      }),
    );

    // Active filter chips appear & can be cleared
    expect(screen.getByRole('button', { name: /Remove Provider: prov-a/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    await waitFor(() => expect(callArgs(api.getSpans).provider).toBeUndefined());
  });

  it('validates min > max ranges and does not send invalid range params', async () => {
    renderPage();
    await screen.findByText('1,234');
    fireEvent.click(screen.getByRole('button', { name: /Advanced Filters/i }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Minimum total tokens' }), { target: { value: '500' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Maximum total tokens' }), { target: { value: '100' } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Total tokens: minimum cannot exceed maximum');
    await new Promise(r => setTimeout(r, 400));
    expect(callArgs(api.getSpans).min_total_tokens).toBeUndefined();
    expect(callArgs(api.getSpans).max_total_tokens).toBeUndefined();
  });
});
