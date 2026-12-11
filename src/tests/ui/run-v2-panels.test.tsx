// The v2 detail panel, milestone timeline and KPI cards.
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { setReducedMotion } from './setup';
import type { AgentNodeEvent } from '@/features/ai-pentest/types';
import { NodeDetailPanel } from '@/features/ai-pentest/components/v2/NodeDetailPanel';
import { MilestoneTimeline } from '@/features/ai-pentest/components/v2/MilestoneTimeline';
import { RunV2Metrics } from '@/features/ai-pentest/components/v2/RunV2Metrics';
import { describeNode } from '@/features/ai-pentest/utils/node-detail';
import { applyNodeEvent, EMPTY_NODES, nodeViews } from '@/features/ai-pentest/utils/run-nodes';
import { buildTemplate } from '@/features/ai-pentest/utils/run-node-template';
import { milestones } from '@/features/ai-pentest/utils/run-v2-metrics';

const ev = (node_id: string, state: AgentNodeEvent['state'], seq: number, branch: string | null = null, over: Partial<AgentNodeEvent> = {}): AgentNodeEvent => ({ node_id, branch, state, sub_status: null, progress: state === 'done' ? 100 : 0, started_at: null, ended_at: null, seq, ...over });
const EPS = [{ id: 'dashboard', name: 'Dashboard' }, { id: 'orders', name: 'Orders' }];
const make = (events: AgentNodeEvent[]) => {
  const template = buildTemplate(EPS);
  return { template, views: nodeViews(template, events.reduce((s, e) => applyNodeEvent(s, e), EMPTY_NODES)) };
};

describe('NodeDetailPanel', () => {
  it('asks to select a stage with an icon and guidance when nothing is selected', () => {
    render(<NodeDetailPanel detail={null} onClose={() => undefined} />);
    expect(screen.getByText('Select a stage')).toBeInTheDocument();
    expect(screen.getByText(/Click any stage or endpoint in the workflow graph/i)).toBeInTheDocument();
  });

  it('shows a waiting input stage with its status, neighbours and a prompt hint', async () => {
    const { template, views } = make([ev('await_login_input', 'waiting', 1, 'auth', { sub_status: 'awaiting login decision', started_at: '2026-12-09T10:00:00Z' })]);
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(<NodeDetailPanel detail={describeNode(template, views, 'await_login_input')} onClose={onClose} onSelect={onSelect} />);
    expect(screen.getByRole('heading', { name: 'Login Decision' })).toBeInTheDocument();
    expect(screen.getByText('User input')).toBeInTheDocument();
    expect(screen.getAllByText('Waiting for input').length).toBeGreaterThan(0);
    expect(screen.getByText('awaiting login decision')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('waiting for you to answer');
    const parents = screen.getByRole('list', { name: 'Parent stages' });
    await userEvent.click(within(parents).getByRole('button', { name: 'Authentication Validation' }));
    expect(onSelect).toHaveBeenCalledWith('login_check');
    await userEvent.click(screen.getByRole('button', { name: 'Close details' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('a running stage shows progress; a finished one shows its duration', () => {
    const { template, views } = make([ev('discover_subdomains', 'running', 1, 'pub', { progress: 35, started_at: '2026-12-09T10:00:00Z' }), ev('crawl_public', 'done', 2, 'pub', { started_at: '2026-12-09T10:00:00Z', ended_at: '2026-12-09T10:01:05Z' })]);
    const { rerender } = render(<NodeDetailPanel detail={describeNode(template, views, 'discover_subdomains')} onClose={() => undefined} />);
    expect(screen.getByRole('progressbar', { name: /progress/i })).toHaveAttribute('aria-valuenow', '35');
    rerender(<NodeDetailPanel detail={describeNode(template, views, 'crawl_public')} onClose={() => undefined} />);
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByText('01:05')).toBeInTheDocument();
  });

  it('an endpoint shows what the surface map knows, or says it knows nothing', () => {
    const { template, views } = make([ev('orders', 'running', 1, 'ep:orders')]);
    const detail = describeNode(template, views, 'orders');
    const { rerender } = render(<NodeDetailPanel detail={detail} endpoint={{ method: 'GET', path: '/api/orders', category: 'REST API', requiresAuth: true, roles: ['admin', 'user'] }} onClose={() => undefined} />);
    expect(screen.getByText('/api/orders')).toBeInTheDocument();
    expect(screen.getByText('REST API')).toBeInTheDocument();
    expect(screen.getByText('Required')).toBeInTheDocument();
    expect(screen.getByText('admin, user')).toBeInTheDocument();
    rerender(<NodeDetailPanel detail={detail} endpoint={null} onClose={() => undefined} />);
    expect(screen.getByText('No details from the attack surface yet.')).toBeInTheDocument();
  });

  it('a collapsed branch lists its stages and has no timeline', () => {
    const { template, views } = make([ev('orders.dep', 'done', 1, 'ep:orders')]);
    render(<NodeDetailPanel detail={describeNode(template, views, 'g:ep:orders')} onClose={() => undefined} />);
    expect(screen.getByRole('heading', { name: 'Orders testing stages' })).toBeInTheDocument();
    expect(within(screen.getByRole('list', { name: 'Stages in this branch' })).getAllByRole('listitem')).toHaveLength(5);
    expect(screen.queryByText('Timeline')).toBeNull();
  });
});

describe('MilestoneTimeline', () => {
  it('shows eight steps, marks the first unreached one as current, and shows time since start', () => {
    const { template, views } = make([
      ev('begin', 'running', 1, null, { started_at: '2026-12-09T10:00:00Z' }),
      ev('discover_subdomains', 'done', 2, 'pub', { ended_at: '2026-12-09T10:00:42Z' }),
    ]);
    render(<MilestoneTimeline milestones={milestones(template, views)} runStartedAt="2026-12-09T10:00:00Z" />);
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(8);
    expect(items[0]).toHaveAttribute('data-state', 'done');
    expect(items[1]).toHaveAttribute('data-state', 'done');
    expect(items[1]).toHaveTextContent('00:42');
    expect(items[2]).toHaveAttribute('data-state', 'current');
    expect(items[2]).toHaveAttribute('aria-current', 'step');
    expect(items[3]).toHaveAttribute('data-state', 'todo');
    expect(screen.getByText('2 of 8')).toBeInTheDocument();
  });

  it('has no current step once everything is reached', () => {
    const all = milestones(...Object.values(make([])) as [never, never]).map((m) => ({ ...m, done: true }));
    render(<MilestoneTimeline milestones={all} />);
    expect(screen.queryAllByRole('listitem').some((li) => li.hasAttribute('aria-current'))).toBe(false);
  });
});

describe('RunV2Metrics', () => {
  const run = { status: 'ATTACK_PLANNING' as const, started_at: new Date(Date.now() - 65_000).toISOString(), completed_at: null };

  it('derives the cards from nodes', () => {
    setReducedMotion(true);
    const { template, views } = make([ev('dashboard', 'done', 1, 'ep:dashboard'), ev('orders', 'running', 2, 'ep:orders')]);
    render(<RunV2Metrics template={template} views={views} run={run} verifiedFindings={3} />);
    const region = screen.getByRole('region', { name: 'Summary' });
    expect(within(region).getByText('Endpoints found')).toBeInTheDocument();
    expect(within(region).getByText('Tested')).toBeInTheDocument();
    expect(within(region).getByRole('progressbar', { name: 'Endpoints tested' })).toHaveAttribute('aria-valuenow', '50');
    expect(within(region).getByText('1 testing now')).toBeInTheDocument();
    expect(within(region).getByText('Verified findings')).toBeInTheDocument();
    expect(within(region).getByText('3')).toBeInTheDocument();
    expect(within(region).getByText(/Started /)).toBeInTheDocument();
  });

  it('shows a dash for findings the run has not reported, and no bar without endpoints', () => {
    const { template, views } = make([]);
    const empty = buildTemplate([]);
    render(<RunV2Metrics template={empty} views={nodeViews(empty, EMPTY_NODES)} run={run} verifiedFindings={null} />);
    expect(screen.getByText('Not reported yet')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByText('Waiting for discovery')).toBeInTheDocument();
    void template; void views;
  });
});
