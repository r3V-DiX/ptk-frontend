import test from 'node:test';
import assert from 'node:assert';
import { calculateCvssV3, parseCvssVector, roundup } from './compiled/cvss-v3.js';

test('CVSS v3.1 standard vectors match FIRST.org reference', () => {
  // Test Vector 1: Critical 9.8 (Unchanged Scope)
  const v1 = parseCvssVector('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H');
  assert.ok(v1);
  const r1 = calculateCvssV3(v1);
  assert.strictEqual(r1.baseScore, 9.8);
  assert.strictEqual(r1.severity, 'Critical');

  // Test Vector 2: Scope Changed Medium 6.4
  const v2 = parseCvssVector('CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:C/C:L/I:L/A:N');
  assert.ok(v2);
  const r2 = calculateCvssV3(v2);
  assert.strictEqual(r2.baseScore, 6.4);
  assert.strictEqual(r2.severity, 'Medium');

  // Test Vector 3: Medium 5.5
  const v3 = parseCvssVector('CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:N/I:N/A:H');
  assert.ok(v3);
  const r3 = calculateCvssV3(v3);
  assert.strictEqual(r3.baseScore, 5.5);
  assert.strictEqual(r3.severity, 'Medium');

  // Test Vector 4: Zero Impact -> 0.0 None
  const v4 = parseCvssVector('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N');
  assert.ok(v4);
  const r4 = calculateCvssV3(v4);
  assert.strictEqual(r4.baseScore, 0.0);
  assert.strictEqual(r4.severity, 'None');
});

test('CVSS v3.1 Edge Cases & Vector Robustness', () => {
  // Edge Case 1: Surrounding quotes and markdown backticks
  const q1 = parseCvssVector('`CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H`');
  assert.ok(q1);
  assert.strictEqual(calculateCvssV3(q1).baseScore, 9.8);

  const q2 = parseCvssVector('"CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H"');
  assert.ok(q2);
  assert.strictEqual(calculateCvssV3(q2).baseScore, 9.8);

  // Edge Case 2: Full URL wrapper (e.g. from NIST NVD)
  const url1 = parseCvssVector('https://nvd.nist.gov/vuln-metrics/cvss/v3-calculator?vector=CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H');
  assert.ok(url1);
  assert.strictEqual(calculateCvssV3(url1).baseScore, 9.8);

  // Edge Case 3: Lowercase input
  const lower = parseCvssVector('cvss:3.1/av:n/ac:l/pr:n/ui:n/s:u/c:h/i:h/a:h');
  assert.ok(lower);
  assert.strictEqual(calculateCvssV3(lower).baseScore, 9.8);

  // Edge Case 4: Extra temporal/environmental metrics appended
  const extra = parseCvssVector('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H/E:F/RL:O/RC:C');
  assert.ok(extra);
  assert.strictEqual(calculateCvssV3(extra).baseScore, 9.8);

  // Edge Case 5: Invalid values return null
  assert.strictEqual(parseCvssVector('CVSS:3.1/AV:UNKNOWN/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H'), null);
  assert.strictEqual(parseCvssVector('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:INVALID/C:H/I:H/A:H'), null);

  // Edge Case 6: Null, undefined, empty string return null
  assert.strictEqual(parseCvssVector(''), null);
  assert.strictEqual(parseCvssVector(null), null);
  assert.strictEqual(parseCvssVector(undefined), null);

  // Edge Case 7: FIRST.org Appendix A roundup precision
  assert.strictEqual(roundup(4.000000000000001), 4.0);
  assert.strictEqual(roundup(4.01), 4.1);
  assert.strictEqual(roundup(0.0), 0.0);
  assert.strictEqual(roundup(-1.5), 0.0);
  assert.strictEqual(roundup(NaN), 0.0);

  // Edge Case 8: Percent-encoded vector string (e.g. from URLs or API parameters)
  const encoded = parseCvssVector('CVSS%3A3.1%2FAV%3AN%2FAC%3AL%2FPR%3AN%2FUI%3AN%2FS%3AU%2FC%3AH%2FI%3AH%2FA%3AH');
  assert.ok(encoded);
  assert.strictEqual(calculateCvssV3(encoded).baseScore, 9.8);
});
