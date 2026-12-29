// The attack surface map component: honest counts, phases, outline, inspector, testing motion and theme tokens.
import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setReducedMotion } from './setup';
import type { CrawlEvent } from '@/features/ai-pentest/types';
import { applyCrawlEvent, crawlView, EMPTY_CRAWL } from '@/features/ai-pentest/utils/crawl-map';
import { fitTransform, layoutCrawl } from '@/features/ai-pentest/utils/crawl-layout';
import { CrawlMap } from '@/features/ai-pentest/components/v2/crawl/CrawlMap';

const view = (events: CrawlEvent[]) => crawlView(events.reduce(applyCrawlEvent, EMPTY_CRAWL));
const host = (seq: number, id = 'h1'): CrawlEvent => ({ type: 'host', seq, id, host: `${id}.example.test`, ip: '192.0.2.1', server: 'nginx' });
const ep = (seq: number, id: string, parent = 'h1', over: Partial<Extract<CrawlEvent, { type: 'endpoint' }>> = {}): CrawlEvent => ({ type: 'endpoint', seq, id, parent_id: parent, method: 'GET', path: `/${id}`, status: 200, content_type: 'text/html', access: 'public', ...over });
const par = (seq: number, id: string, parent: string): CrawlEvent => ({ type: 'param', seq, id, parent_id: parent, name: id, location: 'query' });
const fin = (seq: number, id: string, parent: string, severity: 'critical' | 'high' = 'high'): CrawlEvent => ({ type: 'finding', seq, id, parent_id: parent, title: `Issue ${id}`, severity, cwe: 'CWE-79' });

const EVENTS: CrawlEvent[] = [host(1), host(2, 'h2'), ep(3, 'e1'), ep(4, 'e2', 'h1', { access: 'authenticated' }), par(5, 'p1', 'e1'), fin(6, 'f1', 'p1'), fin(7, 'f2', 'e2', 'critical'), { type: 'phase', seq: 8, phase: 'crawl' }];

// A canvas context that records the colors it is given.
const colors: string[] = [];
beforeEach(() => {
  colors.length = 0;
  setReducedMotion(true);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => new Proxy({}, { get: () => () => undefined, set: (_t, k, v) => { if (k === 'strokeStyle' || k === 'fillStyle') colors.push(String(v)); return true; } }) as unknown as CanvasRenderingContext2D,
  );
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.style.cssText = '';
});
afterEach(() => vi.restoreAllMocks());

const count = (label: string) => within(screen.getByLabelText('What has been found')).getByText(label).parentElement as HTMLElement;

describe('CrawlMap: what it shows', () => {
  it('with no events it is empty and says it is waiting, with zero counts', () => {
    render(<CrawlMap view={view([])} target="example.test" />);
    expect(screen.getByText(/Nothing has been mapped yet/)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Waiting for the crawler');
    for (const l of ['Hosts', 'Endpoints', 'Parameters', 'Findings']) expect(count(l)).toHaveTextContent('0');
    expect(screen.queryByRole('group', { name: 'Findings by severity' })).toBeNull();
  });

  it('counts only what was reported, split by how the page was reached', () => {
    render(<CrawlMap view={view(EVENTS)} target="example.test" />);
    expect(count('Hosts')).toHaveTextContent('2');
    expect(count('Endpoints')).toHaveTextContent('2');
    expect(count('Endpoints')).toHaveTextContent('1 public · 1 logged in');
    expect(count('Parameters')).toHaveTextContent('1');
    expect(count('Findings')).toHaveTextContent('2');
    const sev = screen.getByRole('group', { name: 'Findings by severity' });
    expect(sev).toHaveTextContent('1 critical');
    expect(sev).toHaveTextContent('1 high');
  });

  it('there is no request counter and nothing changes without an event', async () => {
    vi.useFakeTimers();
    render(<CrawlMap view={view(EVENTS)} target="example.test" />);
    expect(screen.queryByText(/requests/i)).toBeNull();
    const before = document.body.textContent;
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(document.body.textContent).toBe(before);
    vi.useRealTimers();
  });

  it('marks the phase in order, and the whole row done once complete', () => {
    const { rerender } = render(<CrawlMap view={view([host(1), { type: 'phase', seq: 2, phase: 'attack' }])} target="t" />);
    const steps = within(screen.getByRole('list', { name: 'Crawl phases' })).getAllByRole('listitem');
    expect(steps.map((s) => s.getAttribute('data-state'))).toEqual(['done', 'done', 'done', 'current', 'todo']);
    expect(steps[3]).toHaveAttribute('aria-current', 'step');
    rerender(<CrawlMap view={view([host(1), { type: 'phase', seq: 2, phase: 'attack' }, { type: 'complete', seq: 3 }])} target="t" />);
    expect(within(screen.getByRole('list', { name: 'Crawl phases' })).getAllByRole('listitem').every((s) => s.getAttribute('data-state') === 'done')).toBe(true);
    expect(screen.getByRole('status')).toHaveTextContent('Crawl complete');
  });

  it('loads nothing from outside: no links, images, frames or scripts, and the canvas is hidden from assistive tech', () => {
    const { container } = render(<CrawlMap view={view(EVENTS)} target="example.test" />);
    expect(container.querySelector('link, img, iframe, script, [src], [href]')).toBeNull();
    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('CrawlMap: outline and inspector', () => {
  it('the List view is the same map as text, and selecting shows plain details', async () => {
    render(<CrawlMap view={view(EVENTS)} target="example.test" />);
    await userEvent.click(screen.getByRole('button', { name: /List/ }));
    const outline = screen.getByRole('region', { name: 'Attack surface outline' });
    expect(within(outline).getByRole('button', { name: /GET \/e1/ })).toBeInTheDocument();
    expect(within(outline).getByRole('button', { name: /Critical: Issue f2/ })).toBeInTheDocument();
    await userEvent.click(within(outline).getByRole('button', { name: /GET \/e2/ }));
    const panel = screen.getByRole('complementary', { name: 'Selected item' });
    expect(within(panel).getByRole('heading', { name: 'GET /e2' })).toBeInTheDocument();
    expect(panel).toHaveTextContent('Logged in');
    expect(panel).toHaveTextContent('h1.example.test');
    expect(within(outline).getByRole('button', { name: /GET \/e2/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('the trail and the contents move between parent and children, and clearing returns to the target', async () => {
    render(<CrawlMap view={view(EVENTS)} target="example.test" />);
    await userEvent.click(screen.getByRole('button', { name: /List/ }));
    await userEvent.click(within(screen.getByRole('region', { name: 'Attack surface outline' })).getByRole('button', { name: /Critical: Issue f2/ }));
    const panel = screen.getByRole('complementary', { name: 'Selected item' });
    await userEvent.click(within(within(panel).getByRole('navigation', { name: 'Where this is' })).getByRole('button', { name: 'GET /e2' }));
    expect(within(panel).getByRole('heading', { name: 'GET /e2' })).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('button', { name: 'Critical: Issue f2' }));
    expect(within(panel).getByRole('heading', { name: 'Critical: Issue f2' })).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('button', { name: 'Clear selection' }));
    expect(within(panel).getByRole('heading', { name: 'example.test' })).toBeInTheDocument();
  });

  it('a selected node that disappears (the map restarted) falls back to the target', async () => {
    const { rerender } = render(<CrawlMap view={view(EVENTS)} target="example.test" />);
    await userEvent.click(screen.getByRole('button', { name: /List/ }));
    await userEvent.click(within(screen.getByRole('region', { name: 'Attack surface outline' })).getByRole('button', { name: /GET \/e1/ }));
    rerender(<CrawlMap view={view([host(1)])} target="example.test" />);
    expect(within(screen.getByRole('complementary', { name: 'Selected item' })).getByRole('heading', { name: 'example.test' })).toBeInTheDocument();
  });

  it('text from the crawler is shown as text, never as markup', async () => {
    const hostile = fin(3, 'f1', 'e1');
    (hostile as { title: string }).title = '<img src=x onerror=alert(1)>';
    const { container } = render(<CrawlMap view={view([host(1), ep(2, 'e1'), hostile])} target="example.test" />);
    await userEvent.click(screen.getByRole('button', { name: /List/ }));
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText(/<img src=x onerror=alert\(1\)>/)).toBeInTheDocument();
  });
});

describe('CrawlMap: canvas', () => {
  const pointerAt = (canvas: Element, x: number, y: number) => {
    fireEvent.pointerDown(canvas, { clientX: x, clientY: y, pointerId: 1 });
    fireEvent.pointerUp(canvas, { clientX: x, clientY: y, pointerId: 1 });
  };

  it('clicking a node on the canvas selects it', () => {
    const v = view(EVENTS);
    const { container } = render(<CrawlMap view={v} target="example.test" />);
    const layout = layoutCrawl(v, 'example.test');
    const fit = fitTransform(layout.bounds, 800, 480);
    const n = layout.byId.get('e2')!;
    pointerAt(container.querySelector('canvas')!, n.x * fit.scale + fit.tx, n.y * fit.scale + fit.ty);
    expect(within(screen.getByRole('complementary', { name: 'Selected item' })).getByRole('heading', { name: 'GET /e2' })).toBeInTheDocument();
  });

  it('clicking empty space clears the selection, and a drag does not select', () => {
    const v = view(EVENTS);
    const { container } = render(<CrawlMap view={v} target="example.test" />);
    const canvas = container.querySelector('canvas')!;
    const layout = layoutCrawl(v, 'example.test');
    const fit = fitTransform(layout.bounds, 800, 480);
    const n = layout.byId.get('e1')!;
    const [x, y] = [n.x * fit.scale + fit.tx, n.y * fit.scale + fit.ty];
    pointerAt(canvas, x, y);
    expect(screen.getByRole('heading', { name: 'GET /e1' })).toBeInTheDocument();
    pointerAt(canvas, 2, 2);
    expect(screen.getByRole('heading', { name: 'example.test' })).toBeInTheDocument();
    fireEvent.pointerDown(canvas, { clientX: x, clientY: y, pointerId: 1 });
    fireEvent.pointerMove(canvas, { clientX: x + 60, clientY: y + 10, pointerId: 1 });
    fireEvent.pointerUp(canvas, { clientX: x + 60, clientY: y + 10, pointerId: 1 });
    expect(screen.getByRole('heading', { name: 'example.test' })).toBeInTheDocument();
  });

  it('dragging turns off fitting, and Fit turns it back on', () => {
    const { container } = render(<CrawlMap view={view(EVENTS)} target="example.test" />);
    const canvas = container.querySelector('canvas')!;
    const fitBtn = screen.getByRole('button', { name: 'Fit to screen' });
    expect(fitBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.pointerDown(canvas, { clientX: 100, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(canvas, { clientX: 180, clientY: 140, pointerId: 1 });
    fireEvent.pointerUp(canvas, { clientX: 180, clientY: 140, pointerId: 1 });
    expect(fitBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(fitBtn);
    expect(fitBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('plus, minus and 0 work from the keyboard, and other keys do nothing', () => {
    render(<CrawlMap view={view(EVENTS)} target="example.test" />);
    const frame = screen.getByRole('group', { name: /Attack surface map\. Drag to pan/ });
    const fitBtn = screen.getByRole('button', { name: 'Fit to screen' });
    fireEvent.keyDown(frame, { key: '+' });
    expect(fitBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.keyDown(frame, { key: '0' });
    expect(fitBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(frame, { key: '-' });
    expect(fitBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.keyDown(frame, { key: 'q' });
    expect(fitBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('Escape clears the selection', () => {
    const v = view(EVENTS);
    const { container } = render(<CrawlMap view={v} target="example.test" />);
    const layout = layoutCrawl(v, 'example.test');
    const fit = fitTransform(layout.bounds, 800, 480);
    const n = layout.byId.get('e1')!;
    pointerAt(container.querySelector('canvas')!, n.x * fit.scale + fit.tx, n.y * fit.scale + fit.ty);
    expect(screen.getByRole('heading', { name: 'GET /e1' })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('group', { name: /Attack surface map\. Drag to pan/ }), { key: 'Escape' });
    expect(screen.getByRole('heading', { name: 'example.test' })).toBeInTheDocument();
  });

  it('draws with theme tokens, and re-reads them when the theme changes', async () => {
    document.documentElement.style.setProperty('--sev-high', 'rgb(1, 2, 3)');
    render(<CrawlMap view={view(EVENTS)} target="example.test" />);
    expect(colors).toContain('rgb(1, 2, 3)');
    colors.length = 0;
    document.documentElement.style.setProperty('--sev-high', 'rgb(9, 8, 7)');
    document.documentElement.setAttribute('data-theme', 'light');
    await waitFor(() => expect(colors).toContain('rgb(9, 8, 7)'));
  });
});

describe('CrawlMap: testing animation', () => {
  const TESTING = [...EVENTS, { type: 'testing', seq: 20, node_id: 'e1' } as CrawlEvent];

  it('says what is being tested', () => {
    render(<CrawlMap view={view(TESTING)} target="example.test" />);
    expect(screen.getByRole('status')).toHaveTextContent('Testing GET /e1');
  });

  it('with reduced motion nothing animates: no frame is requested', () => {
    setReducedMotion(true);
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    render(<CrawlMap view={view(TESTING)} target="example.test" />);
    expect(raf).not.toHaveBeenCalled();
  });

  it('with motion allowed it animates only while testing, and stops when testing ends or it unmounts', () => {
    setReducedMotion(false);
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 7);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined);
    const { rerender, unmount } = render(<CrawlMap view={view(EVENTS)} target="example.test" />);
    expect(raf).not.toHaveBeenCalled();
    rerender(<CrawlMap view={view(TESTING)} target="example.test" />);
    expect(raf).toHaveBeenCalled();
    rerender(<CrawlMap view={view([...TESTING, { type: 'testing', seq: 21, node_id: null }])} target="example.test" />);
    expect(cancel).toHaveBeenCalledWith(7);
    cancel.mockClear();
    rerender(<CrawlMap view={view([...TESTING, { type: 'testing', seq: 22, node_id: 'e1' }])} target="example.test" />);
    unmount();
    expect(cancel).toHaveBeenCalled();
  });
});
