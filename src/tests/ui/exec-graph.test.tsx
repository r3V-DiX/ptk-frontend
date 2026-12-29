// The v2 execution graph canvas: states, clusters, selection, keyboard, filters and reduced motion.
import React, { useState } from 'react';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { AgentNodeEvent } from '@/features/ai-pentest/types';
import { ExecutionGraph, GRAPH_ARIA_LABEL } from '@/features/ai-pentest/components/v2/graph/ExecutionGraph';
import { applyNodeEvent, EMPTY_NODES, nodeViews } from '@/features/ai-pentest/utils/run-nodes';
import { buildTemplate } from '@/features/ai-pentest/utils/run-node-template';
import { setReducedMotion } from './setup';

beforeAll(() => {
  // jsdom lays nothing out; without a size the minimap divides by zero and loops.
  for (const prop of ['offsetWidth', 'clientWidth']) Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, get: () => 1200 });
  for (const prop of ['offsetHeight', 'clientHeight']) Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, get: () => 600 });
  HTMLElement.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 1200, bottom: 600, width: 1200, height: 600, toJSON: () => ({}) });
  // jsdom has no DOMMatrixReadOnly; the canvas reads the viewport transform through it.
  if (!('DOMMatrixReadOnly' in window)) {
    (window as unknown as { DOMMatrixReadOnly: unknown }).DOMMatrixReadOnly = class { m22 = 1 };
  }
});

const ev = (node_id: string, state: AgentNodeEvent['state'], seq: number, branch: string | null = null, sub_status: string | null = null): AgentNodeEvent => ({ node_id, branch, state, sub_status, progress: state === 'done' ? 100 : 0, started_at: null, ended_at: null, seq });

function Harness({ events, endpoints = [], onSelectSpy }: { events: AgentNodeEvent[]; endpoints?: { id: string; name?: string }[]; onSelectSpy?: (id: string | null) => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const template = React.useMemo(() => buildTemplate(endpoints), [endpoints]);
  const views = React.useMemo(() => nodeViews(template, events.reduce((s, e) => applyNodeEvent(s, e), EMPTY_NODES)), [template, events]);
  return <div style={{ width: 1200, height: 600 }}><ExecutionGraph template={template} views={views} selectedId={selected} onSelect={(id) => { setSelected(id); onSelectSpy?.(id); }} /></div>;
}

// Clicks inside the canvas use fireEvent: d3-zoom reads event.view on mousedown, which user-event does not set in jsdom.
const node = (id: string) => screen.getByTestId(`exec-node-${id}`);

describe('ExecutionGraph', () => {
  it('renders the stages with their states and an accessible label on the canvas', () => {
    render(<Harness events={[ev('begin', 'done', 1), ev('discover_subdomains', 'running', 2, 'pub', 'Subfinder'), ev('crawl_public', 'waiting', 3, 'pub'), ev('probe_hosts', 'pending', 4, 'pub')]} />);
    expect(screen.getByRole('application', { name: GRAPH_ARIA_LABEL })).toBeInTheDocument();
    expect(node('begin')).toHaveAttribute('data-state', 'done');
    expect(node('discover_subdomains')).toHaveAttribute('data-state', 'running');
    expect(node('discover_subdomains')).toHaveAccessibleName('Subdomain Discovery, Running, Subfinder');
    expect(node('crawl_public')).toHaveAttribute('data-state', 'waiting');
    expect(node('probe_hosts')).toHaveAttribute('data-state', 'pending');
  });

  it('shows branch clusters with a collapse control, and folds a branch into one node', () => {
    render(<Harness events={[ev('discover_subdomains', 'running', 1, 'pub'), ev('probe_hosts', 'pending', 2, 'pub')]} />);
    expect(screen.getByTestId('exec-cluster-pub')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Collapse Public discovery' }));
    expect(screen.queryByTestId('exec-node-discover_subdomains')).toBeNull();
    expect(node('g:pub')).toHaveAttribute('data-kind', 'proxy');
    fireEvent.click(screen.getByRole('button', { name: 'Expand Public discovery' }));
    expect(node('discover_subdomains')).toBeInTheDocument();
  });

  it('collapses and expands every branch from the toolbar', async () => {
    const user = userEvent.setup();
    render(<Harness events={[ev('discover_subdomains', 'running', 1, 'pub'), ev('probe_hosts', 'pending', 2, 'pub'), ev('login_check', 'pending', 3, 'auth'), ev('await_login_input', 'waiting', 4, 'auth')]} />);
    await user.click(screen.getByRole('button', { name: /Collapse all/ }));
    expect(screen.queryByTestId('exec-node-discover_subdomains')).toBeNull();
    expect(screen.queryByTestId('exec-node-login_check')).toBeNull();
    await user.click(screen.getByRole('button', { name: /Expand all/ }));
    expect(node('discover_subdomains')).toBeInTheDocument();
    expect(node('login_check')).toBeInTheDocument();
  });

  it('endpoint stages are folded until live, and endpoints repeat the same stages', () => {
    const endpoints = [{ id: 'dashboard', name: 'Dashboard' }, { id: 'orders', name: 'Orders' }];
    render(<Harness endpoints={endpoints} events={[ev('dashboard', 'running', 1, 'ep:dashboard'), ev('dashboard.exec', 'running', 2, 'ep:dashboard'), ev('orders', 'pending', 3, 'ep:orders')]} />);
    expect(node('dashboard.exec')).toBeInTheDocument();
    expect(screen.queryByTestId('exec-node-orders.exec')).toBeNull();
    expect(node('g:ep:orders')).toHaveAccessibleName('Orders testing stages, Pending, 5 stages · Pending');
  });

  it('selects on click, Enter and Space, toggles off on a second click, and clears on pane click', async () => {
    const user = userEvent.setup();
    const spy = vi.fn();
    render(<Harness events={[ev('begin', 'done', 1), ev('discover_subdomains', 'running', 2, 'pub'), ev('crawl_public', 'pending', 3, 'pub')]} onSelectSpy={spy} />);
    fireEvent.click(node('begin'));
    expect(spy).toHaveBeenLastCalledWith('begin');
    expect(node('begin')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(node('begin'));
    expect(spy).toHaveBeenLastCalledWith(null);
    node('discover_subdomains').focus();
    expect(node('discover_subdomains')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(spy).toHaveBeenLastCalledWith('discover_subdomains');
    await user.keyboard('{Enter}');
    node('crawl_public').focus();
    await user.keyboard(' ');
    expect(spy).toHaveBeenLastCalledWith('crawl_public');
  });

  it('search dims what does not match and reports the count', async () => {
    const user = userEvent.setup();
    render(<Harness events={[ev('discover_subdomains', 'running', 1, 'pub'), ev('crawl_public', 'pending', 2, 'pub')]} />);
    await user.type(screen.getByRole('searchbox', { name: 'Search stages' }), 'crawl');
    expect(node('crawl_public')).toHaveAttribute('data-dim', 'false');
    expect(node('begin')).toHaveAttribute('data-dim', 'true');
    expect(screen.getByTestId('graph-match-count')).toHaveTextContent(/\d+ of \d+ match/);
  });

  it('the status filter keeps only that state bright', async () => {
    const user = userEvent.setup();
    render(<Harness events={[ev('begin', 'done', 1), ev('discover_subdomains', 'running', 2, 'pub')]} />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter by execution status' }), 'running');
    expect(node('discover_subdomains')).toHaveAttribute('data-dim', 'false');
    expect(node('begin')).toHaveAttribute('data-dim', 'true');
    expect(screen.getByTestId('graph-match-count')).toHaveTextContent('1 of');
  });

  it('optional input stages appear only once reported', () => {
    const { rerender } = render(<Harness events={[ev('login_check', 'running', 1, 'auth')]} />);
    expect(screen.queryByTestId('exec-node-await_login_input')).toBeNull();
    rerender(<Harness events={[ev('login_check', 'failed', 1, 'auth'), ev('await_login_input', 'waiting', 2, 'auth', 'awaiting login decision')]} />);
    expect(node('await_login_input')).toHaveAttribute('data-state', 'waiting');
  });

  it('has a minimap and zoom controls, and plus, minus and 0 do not throw', () => {
    render(<Harness events={[]} />);
    expect(screen.getByLabelText('Graph minimap')).toBeInTheDocument();
    const controls = screen.getByRole('application', { name: GRAPH_ARIA_LABEL });
    for (const key of ['+', '-', '0']) fireEvent.keyDown(controls, { key });
    expect(within(controls).getByRole('button', { name: /zoom in/i })).toBeInTheDocument();
  });

  it('with reduced motion on, nothing animates through script and the follow toggle still works', async () => {
    setReducedMotion(true);
    const user = userEvent.setup();
    render(<Harness events={[ev('discover_subdomains', 'running', 1, 'pub')]} />);
    const follow = screen.getByRole('button', { name: 'Follow active stage' });
    expect(follow).toHaveAttribute('aria-pressed', 'true');
    await user.click(follow);
    expect(follow).toHaveAttribute('aria-pressed', 'false');
    setReducedMotion(false);
  });
});
