// Path: src/tests/target-details-tabs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import { getTabKeys, resolveTab } from '../features/targets/components/target-tabs.ts';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('Target Details tab consolidation', async (t) => {
  await t.test('standalone targets have exactly 7 tabs in the approved order', () => {
    assert.deepEqual([...getTabKeys(false)], [
      'overview', 'findings', 'surface', 'scans', 'intelligence', 'credentials', 'verification',
    ]);
  });

  await t.test('group targets keep Subdomains and drop Auth/Ownership; Timeline is reachable via Scans', () => {
    const keys = [...getTabKeys(true)];
    assert.deepEqual(keys, ['overview', 'subdomains', 'findings', 'surface', 'scans', 'intelligence']);
    assert.ok(!keys.includes('credentials') && !keys.includes('verification'));
  });

  await t.test('Ownership is present and separate for standalone targets', () => {
    assert.ok(getTabKeys(false).includes('verification'));
  });

  await t.test('legacy keys redirect: risk / ai-summary → Intelligence section, timeline → Scans', () => {
    assert.deepEqual(resolveTab('risk', false),       { tab: 'intelligence', section: 'risk' });
    assert.deepEqual(resolveTab('ai-summary', false), { tab: 'intelligence', section: 'ai-summary' });
    assert.deepEqual(resolveTab('timeline', false),   { tab: 'scans', section: null });
    assert.deepEqual(resolveTab('risk', true),        { tab: 'intelligence', section: 'risk' });
    assert.deepEqual(resolveTab('timeline', true),    { tab: 'scans', section: null });
  });

  await t.test('every visible tab resolves to itself with no section', () => {
    for (const k of getTabKeys(false)) assert.deepEqual(resolveTab(k, false), { tab: k, section: null });
    for (const k of getTabKeys(true))  assert.deepEqual(resolveTab(k, true),  { tab: k, section: null });
  });

  await t.test('unknown, empty or unavailable keys fall back to Overview', () => {
    assert.deepEqual(resolveTab(null, false),         { tab: 'overview', section: null });
    assert.deepEqual(resolveTab(undefined, false),    { tab: 'overview', section: null });
    assert.deepEqual(resolveTab('nope', false),       { tab: 'overview', section: null });
    assert.deepEqual(resolveTab('credentials', true), { tab: 'overview', section: null });
    assert.deepEqual(resolveTab('verification', true),{ tab: 'overview', section: null });
    assert.deepEqual(resolveTab('subdomains', false), { tab: 'overview', section: null });
  });

  await t.test('page renders no standalone Risk / Timeline / AI Summary tab and shares one provider', () => {
    const page = read('../app/dashboard/targets/[id]/page.tsx');
    assert.ok(!/tab === 'risk'|tab === 'timeline'|tab === 'ai-summary'/.test(page));
    assert.ok(!/IntelRiskTabWrapper|IntelTimelineTabWrapper/.test(page));
    assert.ok(page.includes('AssetIntelligenceProvider'));
    assert.ok(page.includes('ScansTimelineTab'));
    assert.ok(page.includes("label: 'Scans & Timeline'"));
  });

  await t.test('Intelligence embeds Risk + AI Summary and no longer renders a second findings list', () => {
    const intel = read('../features/targets/intelligence/AssetIntelligenceTab.tsx');
    assert.ok(intel.includes('<AssetRiskPanel') && intel.includes('<AssetAISummaryPanel'));
    assert.ok(!intel.includes('AssetFindingsPanel'));
  });

  await t.test('Scans & Timeline keeps the full scan table and every timeline event type', () => {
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

  await t.test('Overview redesign: same data sources, shared card system, motion helpers, no raw HTML', () => {
    const ov = read('../features/targets/components/OverviewTab.tsx');
    // data/API surface is unchanged: findings top-5, credentials, scan launch, shared intelligence
    for (const needle of ["/findings`", "/credentials`", "'/api/v2/scans'", 'useAssetIntelligence(target.id)', "params: { limit: 5, status: 'open', ordering: 'severity' }"]) {
      assert.ok(ov.includes(needle), `Overview lost: ${needle}`);
    }
    // navigation targets still used (resolved by the page's resolveTab)
    for (const key of ["go('surface')", "go('risk')", "go('credentials')", "go('verification')", "go('timeline')", "go('ai-summary')"]) {
      assert.ok(ov.includes(key), `Overview lost link ${key}`);
    }
    assert.ok(ov.includes('CardHeader') && ov.includes('useCountUp') && ov.includes('staggerIn'));
    assert.ok(!/dangerouslySetInnerHTML|\beval\(/.test(ov));
    assert.ok(!ov.includes('<style>'), 'inline <style> keyframes were replaced by the shared animation helpers');
  });

  await t.test('Header redesign: score chip, accessible tabs with sliding underline, same props and actions', () => {
    const h = read('../features/targets/components/TargetHeader.tsx');
    assert.ok(h.includes('ScorePill') && h.includes('GRADE_LABEL') && !h.includes('GradeRing'));
    assert.ok(h.includes('role="tablist"') && h.includes('role="tab"') && h.includes('aria-selected={isActive}'));
    assert.ok(h.includes("e.key === 'ArrowRight'") && h.includes("'Home'"));
    // all tab keys have an icon, and the original actions are still wired
    for (const key of ['overview', 'findings', 'surface', 'scans', 'intelligence', 'credentials', 'verification', 'subdomains']) {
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
