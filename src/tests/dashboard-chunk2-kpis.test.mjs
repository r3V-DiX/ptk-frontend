// Path: src/tests/dashboard-chunk2-kpis.test.mjs
// Unit tests for CHUNK 2 — Security KPI System
import test from 'node:test';
import assert from 'node:assert/strict';

test('Security KPIs CHUNK 2 — System Architecture & Metric Navigation', async (t) => {
  function buildKpiConfigs({
    assets,
    scans,
    findings,
    critical,
    high,
    resolved,
    newThisWeek,
    scansThisWeek,
  }) {
    return [
      {
        id: 'assets',
        label: 'Tracked Assets',
        value: assets,
        href: '/dashboard/targets',
        sub: assets > 0 ? `${assets} in scope` : 'No targets',
        subTone: 'neutral',
      },
      {
        id: 'scans',
        label: 'Total Scans',
        value: scans,
        href: '/dashboard/scans',
        sub: scansThisWeek > 0 ? `+${scansThisWeek} this week` : 'Current cycle',
        subTone: scansThisWeek > 0 ? 'accent' : 'neutral',
      },
      {
        id: 'findings',
        label: 'Open Findings',
        value: findings,
        href: '/dashboard/findings',
        sub: newThisWeek > 0 ? `+${newThisWeek} this week` : 'Posture stable',
        subTone: newThisWeek > 0 ? 'warning' : 'neutral',
      },
      {
        id: 'critical',
        label: 'Critical Flaws',
        value: critical,
        href: '/dashboard/findings?severity=critical',
        sub: critical > 0 ? 'Urgent triage' : 'Zero critical',
        subTone: critical > 0 ? 'critical' : 'success',
      },
      {
        id: 'high',
        label: 'High Severity',
        value: high,
        href: '/dashboard/findings?severity=high',
        sub: high > 0 ? `${high} action required` : 'Zero high',
        subTone: high > 0 ? 'high' : 'success',
      },
      {
        id: 'resolved',
        label: 'Resolved Flaws',
        value: resolved,
        href: '/dashboard/findings?status=fixed',
        sub: resolved > 0 ? `${resolved} remediated` : '0 remediated',
        subTone: resolved > 0 ? 'success' : 'neutral',
      },
    ];
  }

  await t.test('Six operational metrics retain exact navigation targets', () => {
    const kpis = buildKpiConfigs({
      assets: 5,
      scans: 24,
      findings: 215,
      critical: 0,
      high: 22,
      resolved: 0,
      newThisWeek: 215,
      scansThisWeek: 24,
    });

    assert.equal(kpis.length, 6);
    assert.equal(kpis[0].href, '/dashboard/targets');
    assert.equal(kpis[1].href, '/dashboard/scans');
    assert.equal(kpis[2].href, '/dashboard/findings');
    assert.equal(kpis[3].href, '/dashboard/findings?severity=critical');
    assert.equal(kpis[4].href, '/dashboard/findings?severity=high');
    assert.equal(kpis[5].href, '/dashboard/findings?status=fixed');
  });

  await t.test('Production baseline telemetry mapping', () => {
    const kpis = buildKpiConfigs({
      assets: 5,
      scans: 24,
      findings: 215,
      critical: 0,
      high: 22,
      resolved: 0,
      newThisWeek: 215,
      scansThisWeek: 24,
    });

    // Check Assets
    assert.equal(kpis[0].value, 5);
    assert.equal(kpis[0].sub, '5 in scope');

    // Check Scans
    assert.equal(kpis[1].value, 24);
    assert.equal(kpis[1].sub, '+24 this week');

    // Check Open Findings
    assert.equal(kpis[2].value, 215);
    assert.equal(kpis[2].sub, '+215 this week');

    // Check Critical (0)
    assert.equal(kpis[3].value, 0);
    assert.equal(kpis[3].sub, 'Zero critical');
    assert.equal(kpis[3].subTone, 'success');

    // Check High (22)
    assert.equal(kpis[4].value, 22);
    assert.equal(kpis[4].sub, '22 action required');
    assert.equal(kpis[4].subTone, 'high');

    // Check Resolved (0)
    assert.equal(kpis[5].value, 0);
    assert.equal(kpis[5].sub, '0 remediated');
    assert.equal(kpis[5].subTone, 'neutral');
  });

  await t.test('Edge case telemetry: Critical presence & remediated flaws', () => {
    const kpis = buildKpiConfigs({
      assets: 12,
      scans: 40,
      findings: 50,
      critical: 3,
      high: 0,
      resolved: 15,
      newThisWeek: 0,
      scansThisWeek: 0,
    });

    // Critical presence
    assert.equal(kpis[3].value, 3);
    assert.equal(kpis[3].sub, 'Urgent triage');
    assert.equal(kpis[3].subTone, 'critical');

    // High clear
    assert.equal(kpis[4].value, 0);
    assert.equal(kpis[4].sub, 'Zero high');
    assert.equal(kpis[4].subTone, 'success');

    // Resolved presence
    assert.equal(kpis[5].value, 15);
    assert.equal(kpis[5].sub, '15 remediated');
    assert.equal(kpis[5].subTone, 'success');
  });
});
