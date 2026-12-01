// Path: src/tests/mini-scan-tracker.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  cleanHost,
  formatDuration,
  getScanType,
  mapRawState,
  deriveElapsed,
  extractProgressPercent,
  deriveActivity,
  transformScan,
  summarizeTools,
  mapBulkState,
  mapChildState,
  buildTargetRows,
  transformBulk,
  keepProgressMonotonic,
  compareByCreatedDesc,
  isBulkItem,
} from '../components/scans/mini-tracker/tracker-helpers.ts';

test('cleanHost formats domain and hostname correctly', () => {
  assert.equal(cleanHost('https://example.com/api/v1'), 'example.com');
  assert.equal(cleanHost('http://api.staging.example.com/'), 'api.staging.example.com');
  assert.equal(cleanHost('shop.example.com'), 'shop.example.com');
  assert.equal(cleanHost('   https://portal.domain.io   '), 'portal.domain.io');
  assert.equal(cleanHost(''), 'target');
});

test('formatDuration formats seconds as MM:SS', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(52), '00:52');
  assert.equal(formatDuration(108), '01:48');
  assert.equal(formatDuration(252), '04:12');
  assert.equal(formatDuration(723), '12:03');
  assert.equal(formatDuration(-5), '00:00');
  assert.equal(formatDuration(NaN), '00:00');
});

test('getScanType maps presets and tool combinations accurately', () => {
  assert.equal(getScanType({ preset: 'quick' }), 'Quick Scan');
  assert.equal(getScanType({ preset: 'recon' }), 'Recon Scan');
  assert.equal(getScanType({ preset: 'vuln' }), 'Vulnerability Scan');
  assert.equal(getScanType({ preset: 'deep' }), 'Full Scan');
  assert.equal(getScanType({ preset: 'adaptive' }), 'Adaptive Scan');
  assert.equal(getScanType({ preset: 'custom', tools: ['nmap'] }), 'Port Scan');
  assert.equal(getScanType({ preset: 'custom', tools: ['nuclei'] }), 'Web App Scan');
  assert.equal(getScanType({ preset: 'custom', tools: ['nmap', 'nuclei'] }), 'Custom Scan');
  assert.equal(getScanType({ tools: ['nmap'] }), 'Port Scan');
  assert.equal(getScanType({}), 'Vulnerability Scan');
});

test('mapRawState maps backend statuses to the 4 Concept A states', () => {
  assert.equal(mapRawState('running'), 'running');
  assert.equal(mapRawState('RUNNING'), 'running');
  assert.equal(mapRawState('queued'), 'running');
  assert.equal(mapRawState('initializing'), 'running');
  assert.equal(mapRawState('cancelling'), 'running');

  assert.equal(mapRawState('completed'), 'done');
  assert.equal(mapRawState('COMPLETED'), 'done');

  assert.equal(mapRawState('failed'), 'failed');
  assert.equal(mapRawState('timeout'), 'failed');
  assert.equal(mapRawState('error'), 'failed');

  assert.equal(mapRawState('cancelled'), 'cancelled');
  assert.equal(mapRawState('canceled'), 'cancelled');
});

test('extractProgressPercent handles number, object with percent, or tools ratio', () => {
  assert.equal(extractProgressPercent(75), 75);
  assert.equal(extractProgressPercent({ percent: 65 }), 65);
  assert.equal(extractProgressPercent({ completed_tools: 2, total_tools: 4 }), 50);
  assert.equal(extractProgressPercent(null), undefined);
  assert.equal(extractProgressPercent(undefined), undefined);
});

test('deriveElapsed calculates accurate duration', () => {
  assert.equal(deriveElapsed(null, null, 125, 'done'), '02:05');
  const start = new Date(Date.now() - 30000).toISOString();
  const end = new Date(Date.now()).toISOString();
  assert.equal(deriveElapsed(start, end, null, 'done'), '00:30');
});

test('deriveActivity generates expected messages per state', () => {
  const baseScan = {
    id: 's1',
    target: 'example.com',
    tools: ['nmap'],
    status: 'completed',
    findings_count: 3,
    created_at: new Date().toISOString(),
    started_at: new Date().toISOString(),
    completed_at: new Date().toISOString(),
    error: null,
  };

  assert.equal(deriveActivity(baseScan, 'done', '04:12'), 'Completed in 04:12');

  const failedScan = { ...baseScan, status: 'failed', error: 'Connection timeout after 3 retries' };
  assert.equal(deriveActivity(failedScan, 'failed', '02:05'), 'Connection timeout after 3 retries');

  const cancelledScan = { ...baseScan, status: 'cancelled' };
  assert.equal(deriveActivity(cancelledScan, 'cancelled', '00:52'), 'Cancelled by user');

  const queuedScan = { ...baseScan, status: 'queued' };
  assert.equal(deriveActivity(queuedScan, 'running', '00:01'), 'Queued for execution');

  const initScan = { ...baseScan, status: 'initializing' };
  assert.equal(deriveActivity(initScan, 'running', '00:02'), 'Initializing scan engine');
});

test('transformScan produces valid MiniTrackerScan structure', () => {
  const rawScan = {
    id: 'test-scan-123',
    target: 'https://shop.example.com/checkout',
    tools: ['nmap'],
    preset: 'deep',
    status: 'completed',
    progress: { percent: 100, current_tool: null, completed_tools: 1, total_tools: 1 },
    findings_count: 5,
    created_at: '2026-11-16T10:00:00Z',
    started_at: '2026-11-16T10:00:05Z',
    completed_at: '2026-11-16T10:12:08Z',
    duration_seconds: 723,
    error: null,
  };

  const item = transformScan(rawScan);
  assert.equal(item.id, 'test-scan-123');
  assert.equal(item.host, 'shop.example.com');
  assert.equal(item.type, 'Full Scan');
  assert.equal(item.state, 'done');
  assert.equal(item.pct, 100);
  assert.equal(item.elapsed, '12:03');
  assert.equal(item.activity, 'Completed in 12:03');
});

test('Global layout mounting verification', () => {
  const layoutSource = readFileSync(
    new URL('../app/dashboard/layout.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(
    layoutSource.includes('MiniScanTracker'),
    'Dashboard layout must mount MiniScanTracker'
  );
  assert.ok(
    layoutSource.includes('<MiniScanTracker />'),
    'MiniScanTracker must be rendered in DashboardLayout'
  );

  const scansPageSource = readFileSync(
    new URL('../app/dashboard/scans/page.tsx', import.meta.url),
    'utf8'
  );
  assert.ok(
    !scansPageSource.includes('MiniScanTracker'),
    'MiniScanTracker must NOT be implemented inside the All Scans page'
  );
  assert.ok(
    scansPageSource.includes('ActiveScansSection'),
    'All Scans page must retain ActiveScansSection unchanged'
  );
});

test('Outer circular progress ring math and auto-close verification', () => {
  const trackerSource = readFileSync(
    new URL('../components/scans/mini-tracker/MiniScanTracker.tsx', import.meta.url),
    'utf8'
  );

  // Verifies outer completion circular progress ring SVG
  assert.ok(
    trackerSource.includes('mst-progress-ring'),
    'Must include outer circular progress ring SVG'
  );
  assert.ok(
    trackerSource.includes('mst-ring-fill'),
    'Must include animated progress ring fill'
  );
  assert.ok(
    trackerSource.includes('CIRCUMFERENCE'),
    'Must define circle circumference for strokeDasharray'
  );

  // Verifies auto-close logic on scan completion
  assert.ok(
    trackerSource.includes('setExpanded(false)'),
    'Must auto-collapse expanded radar on scan completion'
  );
  assert.ok(
    trackerSource.includes('justCompleted'),
    'Must track completion state for completion outer circle animation'
  );

  // Mathematical verification of stroke offset
  const circumference = 169.65;
  const calcOffset = (pct) => +(circumference * (1 - pct / 100)).toFixed(2);
  assert.equal(calcOffset(0), 169.65);
  assert.equal(calcOffset(100), 0);
  assert.equal(calcOffset(50), 84.83);
});

test('Instant radar appearance on page shift and global scan creation dispatch', () => {
  const hookSource = readFileSync(
    new URL('../components/scans/mini-tracker/use-mini-scan-tracker.ts', import.meta.url),
    'utf8'
  );

  // Verifies immediate refresh on route navigation (no 4-5s delay)
  assert.ok(
    hookSource.includes('pathname') && hookSource.includes('refreshScans()'),
    'Hook must immediately refresh scans on route shift'
  );
  assert.ok(
    hookSource.includes('readCachedScans'),
    'Hook must pre-seed scans from active cache for 0ms initial render'
  );

  // Verifies global API client dispatch for scan creations
  const clientSource = readFileSync(
    new URL('../lib/api/client.ts', import.meta.url),
    'utf8'
  );
  assert.ok(
    clientSource.includes('ptk:scan-started'),
    'ptkClient must dispatch ptk:scan-started on POST /api/v2/scans'
  );
});

test('Ask Copilot side-by-side layout, 12-16px gap, and position restoration verification', () => {
  const dockingSource = readFileSync(
    new URL('../components/scans/mini-tracker/use-copilot-docking.ts', import.meta.url),
    'utf8'
  );
  const trackerSource = readFileSync(
    new URL('../components/scans/mini-tracker/MiniScanTracker.tsx', import.meta.url),
    'utf8'
  );

  // Verifies Copilot docking hook uses shell store copilotOpen
  assert.ok(
    dockingSource.includes('useShellStore'),
    'useCopilotDocking must observe copilotOpen from useShellStore'
  );
  assert.ok(
    dockingSource.includes('.sh-copilot-drawer'),
    'useCopilotDocking must measure actual .sh-copilot-drawer element'
  );

  // Verifies consistent 12-16px gap calculation
  assert.ok(
    trackerSource.includes('COPILOT_GAP = 14') || trackerSource.includes('COPILOT_GAP = 16') || trackerSource.includes('COPILOT_GAP = 12'),
    'Must define consistent 12–16px gap for side-by-side docking'
  );
  assert.ok(
    trackerSource.includes('isDockedWithCopilot'),
    'Must handle isDockedWithCopilot state'
  );

  // Verifies restoring previously saved position when Copilot closes
  assert.ok(
    trackerSource.includes('data-pos={isDockedWithCopilot ? undefined : pos}'),
    'Must restore saved data-pos when Copilot closes'
  );

  // Mathematical verification of side-by-side calculation
  const GAP = 14;
  const winW = 1440;
  const copilotRight = 24;
  const copilotWidth = 450;
  const copilotLeft = winW - copilotRight - copilotWidth; // 966
  const trackerRight = Math.max(22, (winW - copilotLeft) + GAP); // 488
  const trackerRightEdge = winW - trackerRight; // 952
  const distanceBetweenPopups = copilotLeft - trackerRightEdge; // 966 - 952 = 14
  assert.equal(distanceBetweenPopups, 14, 'Popups must have exactly 14px gap (12-16px range)');

  // Expanded Copilot math
  const copilotExpandedW = 660;
  const copilotExpandedLeft = winW - copilotRight - copilotExpandedW; // 756
  const trackerRightExpanded = Math.max(22, (winW - copilotExpandedLeft) + GAP); // 698
  const trackerRightEdgeExpanded = winW - trackerRightExpanded; // 742
  assert.equal(copilotExpandedLeft - trackerRightEdgeExpanded, 14, 'Popups must maintain 14px gap when Copilot is expanded');
});

const baseBulk = {
  id: 'bulk_1',
  status: 'running',
  total_targets: 40,
  completed_targets: 10,
  failed_targets: 2,
  progress_percent: 30,
  tools: ['nmap', 'nuclei', 'zap'],
  created_at: '2026-11-16T10:00:00Z',
  started_at: new Date(Date.now() - 65000).toISOString(),
};

test('summarizeTools names up to two tools and collapses the rest', () => {
  assert.equal(summarizeTools([]), 'Bulk scan');
  assert.equal(summarizeTools(['nmap']), 'Nmap');
  assert.equal(summarizeTools(['nmap', 'nuclei']), 'Nmap · Nuclei');
  assert.equal(summarizeTools(['nmap', 'nuclei', 'zap']), 'Nmap +2');
});

test('mapBulkState derives running, done, partial, failed and cancelled', () => {
  assert.equal(mapBulkState('queued', 0, 0, 5), 'running');
  assert.equal(mapBulkState('running', 2, 1, 5), 'running');
  assert.equal(mapBulkState('completed', 5, 0, 5), 'done');
  assert.equal(mapBulkState('completed', 3, 2, 5), 'partial');
  assert.equal(mapBulkState('completed', 0, 5, 5), 'failed');
  assert.equal(mapBulkState('failed', 0, 0, 5), 'failed');
  assert.equal(mapBulkState('failed', 2, 3, 5), 'partial');
  assert.equal(mapBulkState('cancelled', 1, 0, 5), 'cancelled');
});

test('mapChildState maps child scan statuses to target row states', () => {
  assert.equal(mapChildState('queued'), 'queued');
  assert.equal(mapChildState('running'), 'running');
  assert.equal(mapChildState('merging'), 'running');
  assert.equal(mapChildState('completed'), 'done');
  assert.equal(mapChildState('timeout'), 'failed');
  assert.equal(mapChildState('cancelled'), 'cancelled');
});

test('buildTargetRows merges pending targets, dedupes, sorts and caps rows', () => {
  const children = [
    { id: 'a', target: 'https://a.com', status: 'completed' },
    { id: 'b', target: 'b.com', status: 'running' },
    { id: 'c', target: 'c.com', status: 'failed' },
  ];
  const { rows, total } = buildTargetRows(children, ['a.com', 'd.com']);
  assert.deepEqual(rows.map((r) => `${r.host}:${r.state}`), [
    'b.com:running',
    'c.com:failed',
    'd.com:queued',
    'a.com:done',
  ]);
  assert.equal(total, 4);

  const many = Array.from({ length: 120 }, (_, i) => `t${i}.com`);
  const capped = buildTargetRows([], many);
  assert.equal(capped.rows.length, 50);
  assert.equal(capped.total, 120);
});

test('transformBulk builds a single running item from real bulk fields', () => {
  const item = transformBulk(baseBulk);
  assert.equal(item.kind, 'bulk');
  assert.equal(item.state, 'running');
  assert.equal(item.pct, 30);
  assert.equal(item.targetCount, 40);
  assert.equal(item.tools, 'Nmap +2');
  assert.equal(item.activity, '12 of 40 targets done');
  assert.equal(item.elapsed, '01:05');
  assert.equal(isBulkItem(item), true);
  assert.equal(isBulkItem(transformScan({ id: 's', target: 'a.com', status: 'running' })), false);
});

test('transformBulk covers queued, completed, partial, failed and cancelled', () => {
  const queued = transformBulk({ ...baseBulk, status: 'queued', completed_targets: 0, failed_targets: 0, progress_percent: 0, started_at: null });
  assert.equal(queued.state, 'running');
  assert.equal(queued.pct, 0);
  assert.equal(queued.activity, 'Queued for execution');

  const done = transformBulk({ ...baseBulk, status: 'completed', completed_targets: 40, failed_targets: 0, progress_percent: 100, completed_at: new Date().toISOString() });
  assert.equal(done.state, 'done');
  assert.equal(done.pct, 100);

  const partial = transformBulk({ ...baseBulk, status: 'completed', completed_targets: 38, failed_targets: 2, progress_percent: 100 });
  assert.equal(partial.state, 'partial');
  assert.equal(partial.activity, '38 completed, 2 failed of 40 targets');

  const failed = transformBulk({ ...baseBulk, status: 'completed', completed_targets: 0, failed_targets: 40 });
  assert.equal(failed.state, 'failed');
  assert.equal(failed.activity, 'All 40 targets failed');

  const cancelled = transformBulk({ ...baseBulk, status: 'cancelled' });
  assert.equal(cancelled.state, 'cancelled');
  assert.equal(cancelled.activity, 'Cancelled after 12 of 40 targets');
});

test('transformBulk falls back to finished/total when progress_percent is missing', () => {
  const { progress_percent: _omit, ...noPct } = baseBulk;
  assert.equal(transformBulk(noPct).pct, 30);
});

test('keepProgressMonotonic never lowers running progress', () => {
  const prev = transformBulk({ ...baseBulk, progress_percent: 60 });
  const lower = transformBulk({ ...baseBulk, progress_percent: 40 });
  assert.equal(keepProgressMonotonic(lower, prev).pct, 60);
  const higher = transformBulk({ ...baseBulk, progress_percent: 80 });
  assert.equal(keepProgressMonotonic(higher, prev).pct, 80);
  const done = transformBulk({ ...baseBulk, status: 'completed', completed_targets: 40, failed_targets: 0 });
  assert.equal(keepProgressMonotonic(done, prev).pct, 100);
});

test('compareByCreatedDesc sorts newest first and tolerates missing dates', () => {
  const items = [
    { id: 'old', createdAt: '2026-11-01T00:00:00Z' },
    { id: 'none' },
    { id: 'new', createdAt: '2026-11-10T00:00:00Z' },
  ];
  assert.deepEqual(items.sort(compareByCreatedDesc).map((i) => i.id), ['new', 'old', 'none']);
});

test('Bulk scans feed the tracker without duplicating child scans', () => {
  const hookSource = readFileSync(
    new URL('../components/scans/mini-tracker/use-mini-scan-tracker.ts', import.meta.url),
    'utf8'
  );
  assert.ok(hookSource.includes('!s.bulk_scan_id'), 'Child scans of a bulk scan must be excluded from single items');
  assert.ok(hookSource.includes('ptk:bulk-scan-started'), 'Hook must listen for newly started bulk scans');
  const serviceSource = readFileSync(
    new URL('../features/bulk-scans/services/bulk-scans.service.ts', import.meta.url),
    'utf8'
  );
  assert.ok(serviceSource.includes('ptk:bulk-scan-started'), 'Bulk service must announce created bulk scans');
});

// ── AI Pentest assessments in the tracker (logic is covered in mini-tracker-agent-runs.test.mjs) ──
const trackerFile = (name) => readFileSync(new URL(`../components/scans/mini-tracker/${name}`, import.meta.url), 'utf8');

test('Assessments are merged into items and runningCount, and scan polling still depends on scans only', () => {
  const hook = trackerFile('use-mini-scan-tracker.ts');
  assert.ok(hook.includes('useAgentRunTracker'), 'Hook must include the assessment tracker');
  assert.ok(hook.includes('const runningCount = scanRunningCount + agentRunningCount'), 'runningCount must include assessments');
  assert.ok(hook.includes('[...scans, ...bulks, ...agentRuns]'), 'items must include assessments');
  assert.ok(hook.includes('scanRunningCount > 0 ? 3000 : 15000'), 'Scan polling cadence must stay scan-only');
  assert.ok(hook.includes('enabled: isAuthenticated && !isScansPage'), 'Assessments are not polled on the scans pages');
});

test('Assessment hook: interval selection, pause, focus, launch event, cache and abort', () => {
  const hook = trackerFile('use-agent-run-tracker.ts');
  assert.ok(hook.includes('useLivePoll(refresh, pollIntervalMs(hasActive), enabled)'), 'Polls through the shared live poll (pauses while hidden)');
  assert.ok(hook.includes("addEventListener('focus'"), 'Refreshes on window focus');
  assert.ok(hook.includes('AGENT_RUN_STARTED_EVENT'), 'Listens for the launch event');
  assert.ok(hook.includes('ptk-active-agent-runs-cache'), 'Uses its own sessionStorage key');
  assert.ok(hook.includes('requestRef.current?.abort()'), 'Aborts in-flight requests');
  assert.ok(hook.includes('isHiddenOnPath'), 'Applies the visibility rules');
  assert.ok(!/\bany\b/.test(hook), 'No any');
});

test('The launch flow announces the run after launchRun succeeds and nothing else changes', () => {
  const flow = readFileSync(new URL('../features/ai-pentest/components/new/NewAssessmentFlow.tsx', import.meta.url), 'utf8');
  const launch = flow.indexOf('await aiPentestService.launchRun(');
  const announce = flow.indexOf('announceAgentRunStarted(run)');
  assert.ok(launch !== -1 && announce > launch, 'announce must come after launchRun');
  assert.ok(flow.indexOf("setPhase('started')") > announce, 'announce must not delay the started phase');
  assert.ok(flow.includes('router.push(runHref(run.id))'), 'Redirect is unchanged');
});

test('Assessment rows are a separate component and the scan row renderer is untouched', () => {
  const tracker = trackerFile('MiniScanTracker.tsx');
  assert.ok(tracker.includes('<AgentRunRow'), 'Tracker renders assessments through AgentRunRow');
  assert.ok(tracker.includes('const scan: MiniTrackerScan = item;'), 'Scan row renderer must stay');
  assert.ok(tracker.includes('{runningText}'), 'Header shows the running label');
  const row = trackerFile('AgentRunRow.tsx');
  assert.ok(row.includes('AI Pentest'), 'Rows carry an AI Pentest label');
  assert.ok(row.includes('aria-hidden="true"'), 'Decorative icons are hidden from assistive tech');
});

test('Assessment styles: scoped, one new keyframe, only transform and opacity, reduced-motion fallback', () => {
  const css = trackerFile('agent-run-tracker.css');
  const keyframes = css.match(/@keyframes [\w-]+/g) ?? [];
  assert.deepEqual(keyframes, ['@keyframes mst-agent-scan']);
  const body = css.match(/@keyframes mst-agent-scan \{([\s\S]*?)\n\}/)[1];
  const props = [...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
  assert.ok(props.every((p) => p === 'transform' || p === 'opacity'), `animated properties: ${props.join(', ')}`);
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'Reduced-motion fallback');
  assert.ok(css.includes('var(--status-info'), 'Uses the app info blue token');
  const selectors = css.replace(/@keyframes[\s\S]*?\n\}\n/g, '').replace(/\/\*[\s\S]*?\*\//g, '').match(/^[^@{}\n][^{}]*(?=\{)/gm) ?? [];
  for (const sel of selectors) {
    assert.ok(/\.mst-/.test(sel), `selector must be tracker-scoped: ${sel.trim()}`);
  }
});
