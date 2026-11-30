// Path: src/tests/target-details-tabs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import { getTabKeys, resolveTab } from '../features/targets/components/target-tabs.ts';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('Target Details tab consolidation', async (t) => {
  await t.test('standalone targets have exactly 8 tabs in the approved order', () => {
    assert.deepEqual([...getTabKeys(false)], [
      'overview', 'scans', 'ai-pentest', 'findings', 'surface', 'intelligence', 'access', 'reports',
    ]);
  });

  await t.test('group targets keep Subdomains and have no Access, AI Pentest or Reports tab', () => {
    const keys = [...getTabKeys(true)];
    assert.deepEqual(keys, ['overview', 'subdomains', 'scans', 'findings', 'surface', 'intelligence']);
    assert.ok(!keys.includes('access') && !keys.includes('ai-pentest') && !keys.includes('reports'));
  });

  await t.test('legacy keys redirect: risk / ai-summary → Intelligence, timeline → Scans, credentials / verification / ownership → Access', () => {
    assert.deepEqual(resolveTab('risk', false),         { tab: 'intelligence', view: null, section: 'risk' });
    assert.deepEqual(resolveTab('ai-summary', false),   { tab: 'intelligence', view: null, section: 'ai-summary' });
    assert.deepEqual(resolveTab('timeline', false),     { tab: 'scans', view: 'scans', section: null });
    assert.deepEqual(resolveTab('risk', true),          { tab: 'intelligence', view: null, section: 'risk' });
    assert.deepEqual(resolveTab('timeline', true),      { tab: 'scans', view: 'scans', section: null });
    assert.deepEqual(resolveTab('credentials', false),  { tab: 'access', view: 'auth-roles', section: null });
    assert.deepEqual(resolveTab('verification', false), { tab: 'access', view: 'ownership', section: null });
    assert.deepEqual(resolveTab('ownership', false),    { tab: 'access', view: 'ownership', section: null });
  });

  await t.test('every visible tab resolves to itself; only Scans and Access carry a view', () => {
    for (const isGroup of [false, true]) {
      for (const k of getTabKeys(isGroup)) {
        const r = resolveTab(k, isGroup);
        assert.equal(r.tab, k);
        assert.equal(r.section, null);
        assert.equal(r.view !== null, k === 'scans' || k === 'access', `view for ${k}`);
      }
    }
    assert.equal(resolveTab('scans', false).view, 'scans');
    assert.equal(resolveTab('access', false).view, 'ownership');
  });

  await t.test('view is validated against a per-tab allowlist', () => {
    assert.equal(resolveTab('scans', false, 'schedules').view, 'schedules');
    assert.equal(resolveTab('scans', true, 'schedules').view, 'schedules');
    assert.equal(resolveTab('access', false, 'credentials').view, 'auth-roles');
    assert.equal(resolveTab('access', false, 'auth-roles').view, 'auth-roles');
    // unknown or cross-tab views fall back to the tab default
    assert.equal(resolveTab('scans', false, 'credentials').view, 'scans');
    assert.equal(resolveTab('access', false, 'schedules').view, 'ownership');
    assert.equal(resolveTab('scans', false, '<script>').view, 'scans');
    // tabs without views never expose one
    assert.equal(resolveTab('findings', false, 'schedules').view, null);
    // an explicit valid view wins over a legacy key's default
    assert.equal(resolveTab('credentials', false, 'credentials').view, 'auth-roles');
  });

  await t.test('unknown, empty or unavailable keys fall back to Overview', () => {
    const overview = { tab: 'overview', view: null, section: null };
    assert.deepEqual(resolveTab(null, false),          overview);
    assert.deepEqual(resolveTab(undefined, false),     overview);
    assert.deepEqual(resolveTab('nope', false),        overview);
    assert.deepEqual(resolveTab('__proto__', false),   overview);
    assert.deepEqual(resolveTab('constructor', false), overview);
    assert.deepEqual(resolveTab('access', true),       overview);
    assert.deepEqual(resolveTab('credentials', true),  overview);
    assert.deepEqual(resolveTab('verification', true), overview);
    assert.deepEqual(resolveTab('reports', true),      overview);
    assert.deepEqual(resolveTab('subdomains', false),  overview);
  });

  await t.test('page keeps the existing keys, relabels Scans, reads tab/view from the URL and shares one provider', () => {
    const page = read('../app/dashboard/targets/[id]/page.tsx');
    assert.ok(!/tab === 'risk'|tab === 'timeline'|tab === 'ai-summary'/.test(page));
    assert.ok(!/IntelRiskTabWrapper|IntelTimelineTabWrapper/.test(page));
    assert.ok(page.includes('AssetIntelligenceProvider'));
    assert.ok(page.includes('TargetScansTab') && page.includes('TargetAccessTab'));
    assert.ok(page.includes("scans:        { label: 'Scans'"));
    assert.ok(page.includes("searchParams.get('tab')") && page.includes("searchParams.get('view')"));
    assert.ok(page.includes('resolveTab(requestedTab, isGroup, requestedView)'));
  });

  await t.test('Scans adds a Schedules view; Access groups Ownership and Auth & Roles', () => {
    const scans = read('../features/targets/components/TargetScansTab.tsx');
    assert.ok(scans.includes("label: 'Schedules'") && scans.includes('<ScansTimelineTab') && scans.includes('<ScheduledScansList'));
    const access = read('../features/targets/components/TargetAccessTab.tsx');
    for (const label of ["'Ownership'", "'Auth & Roles'"]) assert.ok(access.includes(label), label);
    assert.ok(!access.includes("'Credentials'"));
    assert.ok(access.includes('<OwnershipVerificationPanel') && access.includes('<TargetCredentialsTab'));
  });

  await t.test('Schedules and Reports are scoped without widening the fetched data', () => {
    const list = read('../components/scheduled-scans/ScheduledScansList.tsx');
    assert.ok(list.includes('belongsToTarget') && list.includes('search:'));
    const reports = read('../features/targets/components/TargetReportsTab.tsx');
    assert.ok(reports.includes('useReportsList') && reports.includes('q: targetHost'));
    assert.ok(reports.includes('display_name.toLowerCase() === host'));
  });

  await t.test('AI Pentest tab is a scoped panel with a locked target and never rewrites the URL', () => {
    const tab = read('../features/targets/components/TargetAiPentestTab.tsx');
    assert.ok(tab.includes('<TargetAiPentestPanel') && tab.includes('target={scoped}'));
    const panel = read('../features/ai-pentest/components/TargetAiPentestPanel.tsx');
    assert.ok(panel.includes('lockedTarget: target') && panel.includes('ws.startAssessment(target.id, true)'));
    assert.ok(!panel.includes('router.replace') && !panel.includes('router.push'));
    const data = read('../features/ai-pentest/hooks/use-ai-pentest-data.ts');
    assert.ok(data.includes('if (!lockedId)'));
  });

  await t.test('Intelligence embeds Risk + AI Summary and no longer renders a second findings list', () => {
    const intel = read('../features/targets/intelligence/AssetIntelligenceTab.tsx');
    assert.ok(intel.includes('<AssetRiskPanel') && intel.includes('<AssetAISummaryPanel'));
    assert.ok(!intel.includes('AssetFindingsPanel'));
  });

  await t.test('Scans keeps the full scan table and every timeline event type', () => {
    const combo = read('../features/targets/components/ScansTimelineTab.tsx');
    assert.ok(combo.includes('<ScansTab') && combo.includes('<AssetTimelineTab'));
    // sub-tabs: one section visible at a time, both kept mounted so timeline filters persist
    assert.ok(combo.includes("label: 'Scan History'") && combo.includes("label: 'Security Timeline'"));
    assert.ok(combo.includes("role=\"tablist\"") && combo.includes('hidden={sub !==') );
    const tl = read('../features/targets/intelligence/AssetTimelineTab.tsx');
    for (const type of ["'score_change'", "'scan_completed'", "'scan_failed'", "'scan_queued'"]) {
      assert.ok(tl.includes(type), `timeline lost event type ${type}`);
    }
  });

  await t.test('Intelligence redesign: presentational panels fetch nothing and render no raw HTML', () => {
    const dir = new URL('../features/targets/intelligence/', import.meta.url);
    const files = readdirSync(dir).filter(f => f.endsWith('.tsx') || f.endsWith('.ts'));
    for (const f of files) {
      const src = readFileSync(new URL(f, dir), 'utf8');
      assert.ok(!/dangerouslySetInnerHTML|\beval\(|\.innerHTML\s*=/.test(src), `${f} uses unsafe rendering`);
    }
    for (const f of ['AssetHeroCard', 'AssetRiskPanel', 'AssetTechPanel', 'AssetExposurePanel', 'AssetRelationshipsPanel', 'AssetIntelligenceTab', 'useIntelMotion']) {
      const src = readFileSync(new URL(`${f}.ts${f === 'useIntelMotion' ? '' : 'x'}`, dir), 'utf8');
      assert.ok(!/ptkClient|targetsAPI|targetsService|\bfetch\(|axios/.test(src), `${f} must not fetch data`);
    }
  });

  await t.test('Intelligence redesign: motion honors prefers-reduced-motion; pills are interactive only when a handler is given', () => {
    const motion = read('../features/targets/intelligence/useIntelMotion.ts');
    assert.ok(motion.includes('prefers-reduced-motion: reduce'));
    const risk = read('../features/targets/intelligence/AssetRiskPanel.tsx');
    assert.ok(risk.includes('if (!onClick) return <div'));
    assert.ok(risk.includes('aria-pressed'));
    const tab = read('../features/targets/intelligence/AssetIntelligenceTab.tsx');
    assert.ok(tab.includes('<AssetTechPanel') && tab.includes('<AssetExposurePanel') && tab.includes('<AssetRelationshipsPanel'));
  });

  await t.test('Intelligence layout: one surface per card, no footer row, capped + scrolling lists, sanitised text', () => {
    const tab = read('../features/targets/intelligence/AssetIntelligenceTab.tsx');
    assert.ok(!tab.includes('FindingsLinkRow'), 'separate Findings footer row must be gone');
    assert.ok(tab.includes('rounded-[22px]'));
    const rel = read('../features/targets/intelligence/AssetRelationshipsPanel.tsx');
    assert.ok(rel.includes('RECENT_SCAN_ROWS = 5') && rel.includes('View all scans'));
    assert.ok(rel.includes('overflowY'));
    const exp = read('../features/targets/intelligence/AssetExposurePanel.tsx');
    assert.ok(exp.includes('SUBDOMAIN_PREVIEW = 5') && exp.includes('Bulk scan'));
    assert.ok(exp.includes('safeText(s.host)') && exp.includes('encodeURIComponent(s.host)'));
    const parts = read('../features/targets/intelligence/AttackSurfaceParts.tsx');
    assert.ok(parts.includes('ColumnHead') && parts.includes('CodeChip'));
  });

  await t.test('Intelligence: compact AI card, scan-aware attack-surface empties, severity rows', () => {
    const ai = read('../features/targets/intelligence/AssetAISummaryPanel.tsx');
    assert.ok(ai.includes('Generate Briefing') && ai.includes('ptk-ping'));
    assert.ok(!ai.includes('Security briefing for this asset'), 'long duplicated copy must be gone');
    const parts = read('../features/targets/intelligence/AttackSurfaceParts.tsx');
    assert.ok(parts.includes('EmptyByScan') && parts.includes('ranTools') && parts.includes('ptk-spin'));
    const tab = read('../features/targets/intelligence/AssetIntelligenceTab.tsx');
    assert.ok(tab.includes('toolsUsed={data.tools_used}'));
    const risk = read('../features/targets/intelligence/AssetRiskPanel.tsx');
    assert.ok(risk.includes('flex-1') && risk.includes('aria-pressed'));
  });

  await t.test('Overview redesign: no requests of its own, shared intelligence, typed components, no raw HTML', () => {
    const ov = read('../features/targets/components/OverviewTab.tsx');
    // the tab reads props the page already loads plus the shared /intelligence profile
    assert.ok(ov.includes('useAssetIntelligence(target.id)'));
    assert.ok(!/ptkClient|axios|fetch\(/.test(ov), 'Overview must not make its own requests');
    // navigation targets still used (resolved by the page's resolveTab)
    for (const key of ["go('surface')", "go('ai-summary')", "'verification'", "'credentials'", "go('subdomains')"]) {
      assert.ok(ov.includes(key), `Overview lost link ${key}`);
    }
    const dir = new URL('../features/targets/components/overview/', import.meta.url);
    for (const f of readdirSync(dir).filter(n => n.endsWith('.tsx'))) {
      const src = readFileSync(new URL(f, dir), 'utf8');
      assert.ok(!/dangerouslySetInnerHTML|\beval\(|new Function|innerHTML|localStorage|sessionStorage|console\./.test(src), `${f} uses a forbidden API`);
    }
    assert.ok(!/dangerouslySetInnerHTML|\beval\(/.test(ov));
    assert.ok(!ov.includes('<style>'));
  });

  await t.test('Header redesign: name opens info popup, accessible tabs with sliding underline, same props and actions', () => {
    const h = read('../features/targets/components/TargetHeader.tsx');
    assert.ok(!h.includes('ScorePill') && !h.includes('Added {timeAgo') && !h.includes('Scanned {timeAgo') && h.includes('TargetInfoDialog'));
    assert.ok(h.includes('role="tablist"') && h.includes('role="tab"') && h.includes('aria-selected={isActive}'));
    assert.ok(h.includes("e.key === 'ArrowRight'") && h.includes("'Home'"));
    // all tab keys have an icon, and the original actions are still wired
    for (const key of ['overview', 'subdomains', 'scans', "'ai-pentest'", 'findings', 'surface', 'intelligence', 'access', 'reports']) {
      assert.ok(new RegExp(`${key}:\\s+\\w+,`).test(h), `no icon for tab ${key}`);
    }
    for (const needle of ['<ScanButton', 'onEditClick', 'onDeleteClick', 'onTabChange(t.key)']) assert.ok(h.includes(needle), needle);
    assert.ok(!h.includes('dangerouslySetInnerHTML'));
  });

  await t.test('Attack Surface standalone path no longer fetches findings', () => {
    const src = read('../features/targets/components/AttackSurfaceTab.tsx');
    assert.ok(src.includes('useAssetIntelligence'));
    // findings fetch is confined to the group-only hook
    assert.equal((src.match(/getFindings\(/g) ?? []).length, 1);
    assert.ok(src.indexOf('getFindings(') > src.indexOf('function useGroupSurface'));
    assert.ok(src.indexOf('getFindings(') < src.indexOf('export function AttackSurfaceTab'));
  });
});
