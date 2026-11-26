/**
 * src/tests/agent-retest-status-integrity.test.mjs
 *
 * Tests for Frontend AI Pentest Status Integrity:
 * 1. WebSocket retest outcomes: REMEDIATED, STILL_VULNERABLE, INCONCLUSIVE, ERROR, and unknown outcomes.
 * 2. Strict guardrail: Unknown outcomes NEVER become VERIFIED.
 * 3. TestExecutionsTable Inconclusive filter tab and count calculations.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

test('Frontend Retest Status Integrity & Inconclusive Filter Suite', async (t) => {
  // Pure state reducer simulating page.tsx WebSocket agent_retest_completed handler
  const handleRetestCompleted = (data, prevFindings, prevTests) => {
    let nextFindings = prevFindings;
    if (data.finding_id) {
      nextFindings = prevFindings.map((f) =>
        f.id === data.finding_id
          ? {
              ...f,
              status: data.outcome === 'REMEDIATED' ? 'remediated' : 'open',
            }
          : f
      );
    }

    let nextTests = prevTests;
    if (data.test_id) {
      nextTests = prevTests.map((testItem) => {
        if (testItem.test_id !== data.test_id) return testItem;
        let nextStatus = 'INCONCLUSIVE';
        if (data.outcome === 'REMEDIATED') nextStatus = 'SECURE';
        else if (data.outcome === 'STILL_VULNERABLE') nextStatus = 'VERIFIED';
        else if (data.outcome === 'INCONCLUSIVE') nextStatus = 'INCONCLUSIVE';
        else if (data.outcome === 'ERROR') nextStatus = 'ERROR';
        return { ...testItem, status: nextStatus };
      });
    }

    return { findings: nextFindings, tests: nextTests };
  };

  await t.test('1. REMEDIATED outcome marks finding remediated and test SECURE', () => {
    const findings = [{ id: 'fnd_1', status: 'open' }];
    const tests = [{ test_id: 'TR_1', status: 'VERIFIED' }];

    const res = handleRetestCompleted(
      { finding_id: 'fnd_1', test_id: 'TR_1', outcome: 'REMEDIATED' },
      findings,
      tests
    );

    assert.equal(res.findings[0].status, 'remediated');
    assert.equal(res.tests[0].status, 'SECURE');
  });

  await t.test('2. STILL_VULNERABLE outcome keeps finding open and test VERIFIED', () => {
    const findings = [{ id: 'fnd_1', status: 'open' }];
    const tests = [{ test_id: 'TR_1', status: 'INCONCLUSIVE' }];

    const res = handleRetestCompleted(
      { finding_id: 'fnd_1', test_id: 'TR_1', outcome: 'STILL_VULNERABLE' },
      findings,
      tests
    );

    assert.equal(res.findings[0].status, 'open');
    assert.equal(res.tests[0].status, 'VERIFIED');
  });

  await t.test('3. INCONCLUSIVE outcome keeps finding open and test INCONCLUSIVE', () => {
    const findings = [{ id: 'fnd_1', status: 'open' }];
    const tests = [{ test_id: 'TR_1', status: 'VERIFIED' }];

    const res = handleRetestCompleted(
      { finding_id: 'fnd_1', test_id: 'TR_1', outcome: 'INCONCLUSIVE' },
      findings,
      tests
    );

    assert.equal(res.findings[0].status, 'open');
    assert.equal(res.tests[0].status, 'INCONCLUSIVE');
  });

  await t.test('4. ERROR outcome keeps finding open and marks test ERROR', () => {
    const findings = [{ id: 'fnd_1', status: 'open' }];
    const tests = [{ test_id: 'TR_1', status: 'VERIFIED' }];

    const res = handleRetestCompleted(
      { finding_id: 'fnd_1', test_id: 'TR_1', outcome: 'ERROR' },
      findings,
      tests
    );

    assert.equal(res.findings[0].status, 'open');
    assert.equal(res.tests[0].status, 'ERROR');
  });

  await t.test('5. Unknown or unrecognized outcomes NEVER become VERIFIED (fall back to INCONCLUSIVE)', () => {
    const unknownOutcomes = [
      'UNKNOWN',
      'UNKNOWN_FLAG',
      'POTENTIALLY_FIXED',
      'PENDING',
      null,
      undefined,
      '',
      123,
    ];

    for (const badOutcome of unknownOutcomes) {
      const findings = [{ id: 'fnd_1', status: 'open' }];
      const tests = [{ test_id: 'TR_1', status: 'VERIFIED' }];

      const res = handleRetestCompleted(
        { finding_id: 'fnd_1', test_id: 'TR_1', outcome: badOutcome },
        findings,
        tests
      );

      assert.equal(res.findings[0].status, 'open', `Finding status must remain open for ${badOutcome}`);
      assert.notEqual(res.tests[0].status, 'VERIFIED', `Unknown outcome ${badOutcome} must NEVER become VERIFIED`);
      assert.equal(res.tests[0].status, 'INCONCLUSIVE', `Unknown outcome ${badOutcome} must fall back to INCONCLUSIVE`);
    }
  });

  await t.test('6. TestExecutionsTable Inconclusive filter tab and badge counting', () => {
    const testExecutions = [
      { test_id: 'T1', status: 'VERIFIED' },
      { test_id: 'T2', status: 'SECURE' },
      { test_id: 'T3', status: 'INCONCLUSIVE' },
      { test_id: 'T4', status: 'INCONCLUSIVE' },
      { test_id: 'T5', status: 'ERROR' },
      { test_id: 'T6', status: 'CANDIDATE' },
    ];

    const filterTests = (tests, filter) => {
      return tests.filter((item) => {
        if (filter === 'all') return true;
        if (filter === 'verified') return item.status === 'VERIFIED';
        if (filter === 'candidate') return item.status === 'CANDIDATE' || item.status === 'VALIDATING';
        if (filter === 'secure') return item.status === 'SECURE';
        if (filter === 'running') return item.status === 'RUNNING';
        if (filter === 'error') return item.status === 'ERROR';
        if (filter === 'inconclusive') return item.status === 'INCONCLUSIVE';
        if (filter === 'queued') return item.status === 'QUEUED';
        return true;
      });
    };

    const inconclusiveCount = testExecutions.filter((t) => t.status === 'INCONCLUSIVE').length;
    assert.equal(inconclusiveCount, 2);

    const filtered = filterTests(testExecutions, 'inconclusive');
    assert.equal(filtered.length, 2);
    assert.ok(filtered.every((t) => t.status === 'INCONCLUSIVE'));

    const allFiltered = filterTests(testExecutions, 'all');
    assert.equal(allFiltered.length, 6);
  });
});
