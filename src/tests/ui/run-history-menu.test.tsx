// Run history menu: which runs are listed, how they read, and how the menu is operated.
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RunHistoryMenu } from '@/features/ai-pentest/components/run/RunHistoryMenu';
import { runHistoryFor } from '@/features/ai-pentest/utils/run-history';
import { makeRun } from './fixtures';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

Element.prototype.scrollIntoView = vi.fn(); // not implemented by jsdom
vi.setConfig({ testTimeout: 20_000 }); // 60-row menus are slow on a loaded machine

const NOW = Date.parse('2026-03-01T12:00:00Z');
const id = (n: number) => `arun_${n.toString(16).padStart(16, '0')}`;
const DAY_MS = 86_400_000;
const run = (n: number, over = {}) => {
  const start = Date.parse('2026-01-01T10:00:00Z') + n * DAY_MS;
  return makeRun({ id: id(n), status: 'COMPLETED', started_at: new Date(start).toISOString(), completed_at: new Date(start + 760_000).toISOString(), findings_count: n, ...over });
};

describe('runHistoryFor', () => {
  const current = run(5);
  it('keeps only the exact target and sorts newest first', () => {
    const list = runHistoryFor([run(1), run(7, { target_id: 't2' }), run(3), current], current, []);
    expect(list.map((r) => r.id)).toEqual([id(5), id(3), id(1)]);
  });
  it('falls back to the exact host only when the current run has no target id', () => {
    const noTarget = run(5, { target_id: '', application_domain: 'a.example.com' });
    const list = runHistoryFor(
      [run(1, { target_id: '', application_domain: 'a.example.com' }), run(2, { target_id: '', application_domain: 'b.example.com' }), run(3, { target_id: 't1', application_domain: 'a.example.com' }), noTarget],
      noTarget,
      [],
    );
    expect(list.map((r) => r.id)).toEqual([id(5), id(3), id(1)]); // b.example.com is excluded
  });
  it('has no artificial limit', () => {
    const many = Array.from({ length: 120 }, (_, i) => run((i % 28) + 1, { id: id(1000 + i) }));
    expect(runHistoryFor(many, many[0], [])).toHaveLength(120);
  });
  it('puts runs without a start time last, never first, and still lists the current run', () => {
    const queued = run(9, { status: 'PENDING', started_at: null, completed_at: null });
    const invalid = run(8, { started_at: 'garbage' });
    const list = runHistoryFor([queued, invalid, run(1)], run(2), []);
    expect(list.map((r) => r.id)).toEqual([id(2), id(1), id(8), id(9)]);
  });
});

function setup(runs = Array.from({ length: 60 }, (_, i) => run(i + 1)), props = {}) {
  const current = runs[Math.min(10, runs.length - 1)];
  const history = runHistoryFor(runs, current, []);
  render(<RunHistoryMenu runs={history} currentId={current.id} host="api.example.com" state="ready" now={NOW} {...props} />);
  return { current, history };
}
const open = () => userEvent.setup().click(screen.getByRole('button', { name: /runs/ }));

describe('RunHistoryMenu', () => {
  it('shows the full count and lists all 60 runs', async () => {
    setup();
    expect(screen.getByRole('button', { name: /60 runs/ })).toHaveAttribute('aria-haspopup', 'menu');
    await open();
    expect(screen.getAllByRole('menuitem')).toHaveLength(60);
  });

  it('marks only the current run, with Current and aria-current', async () => {
    const { current } = setup();
    await open();
    const marked = screen.getAllByRole('menuitem').filter((i) => i.hasAttribute('aria-current'));
    expect(marked).toHaveLength(1);
    expect(within(marked[0]).getByText('Current')).toBeInTheDocument();
    expect(current.id).toBe(id(11));
  });

  it('shows date, status, duration and findings; hides findings for Running and Queued', async () => {
    const runs = [run(1), run(2, { status: 'ATTACK_PLANNING', completed_at: null, findings_count: 99 }), run(3, { status: 'PENDING', started_at: null, completed_at: null, findings_count: 99 }), run(4, { status: 'FAILED' }), run(5, { status: 'CANCELLED' })];
    setup(runs);
    await open();
    const items = screen.getAllByRole('menuitem');
    const all = items.map((i) => i.textContent ?? '');
    expect(all.filter((t) => /\bfindings?\b/.test(t))).toHaveLength(3);
    expect(all.some((t) => t.includes('Completed') && t.includes('12m 40s') && t.includes('1 finding'))).toBe(true);
    expect(all.some((t) => t.includes('Failed'))).toBe(true);
    expect(all.some((t) => t.includes('Cancelled'))).toBe(true);
    expect(all.some((t) => t.includes('Queued') && t.includes('Not started') && !t.includes('finding'))).toBe(true);
    expect(all.some((t) => t.includes('Testing') && !t.includes('finding'))).toBe(true);
  });

  it('navigates to the clicked run with the router, and does nothing for the current run', async () => {
    push.mockClear();
    setup();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /runs/ }));
    await user.click(screen.getAllByRole('menuitem').find((i) => i.hasAttribute('aria-current'))!);
    expect(push).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /runs/ }));
    await user.click(screen.getAllByRole('menuitem')[0]);
    expect(push).toHaveBeenCalledWith(`/dashboard/ai-pentest/${id(60)}`);
  });

  it('is operated from the keyboard: arrows, Home, End, Enter, Escape returns focus', async () => {
    push.mockClear();
    setup();
    const user = userEvent.setup();
    const trigger = screen.getByRole('button', { name: /runs/ });
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    const items = screen.getAllByRole('menuitem');
    expect(items[49]).toHaveFocus(); // starts on the current run (11th oldest of 60)
    await user.keyboard('{ArrowDown}');
    expect(items[50]).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(items[48]).toHaveFocus();
    await user.keyboard('{Home}');
    expect(items[0]).toHaveFocus();
    await user.keyboard('{End}');
    expect(items[59]).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(items[0]).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(push).toHaveBeenCalledWith(`/dashboard/ai-pentest/${id(60)}`);

    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('RunHistoryMenu states', () => {
  const base = { currentId: id(1), host: 'api.example.com', now: NOW };
  it('single run: non-clickable "1 run"', () => {
    render(<RunHistoryMenu {...base} runs={[run(1)]} state="ready" />);
    expect(screen.getByText('1 run')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
  it('loading shows a skeleton', () => {
    render(<RunHistoryMenu {...base} runs={[]} state="loading" />);
    expect(screen.getByRole('status', { name: 'Loading run history' })).toBeInTheDocument();
  });
  it('error shows quiet inline text', () => {
    render(<RunHistoryMenu {...base} runs={[]} state="error" />);
    expect(screen.getByRole('status')).toHaveTextContent('Run history unavailable');
  });
  it('empty history renders nothing', () => {
    const { container } = render(<RunHistoryMenu {...base} runs={[]} state="ready" />);
    expect(container).toBeEmptyDOMElement();
  });
  it('a long host stays in the trigger tooltip', () => {
    const host = `${'a'.repeat(120)}.example.com`;
    render(<RunHistoryMenu {...base} host={host} runs={[run(1), run(2)]} state="ready" />);
    expect(screen.getByRole('button')).toHaveAttribute('title', `Run history for ${host}`);
  });
});
