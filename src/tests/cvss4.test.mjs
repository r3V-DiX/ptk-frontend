import test from 'node:test';
import assert from 'node:assert';
import { calculateCvssV4, parseCvss4Vector } from './compiled/cvss-v4.js';

test('CVSS v4.0 default and standard vectors match FIRST.org reference', () => {
  // Test 1: Critical 10.0 (Log4Shell style with high downstream impact)
  const v1 = parseCvss4Vector('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:H/SI:H/SA:H');
  assert.ok(v1);
  const r1 = calculateCvssV4(v1);
  assert.strictEqual(r1.score, 10.0);
  assert.strictEqual(r1.severity, 'Critical');

  // Test 2: Standard Base Critical 9.3 (Subsequent system impact = None)
  const v2 = parseCvss4Vector('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N');
  assert.ok(v2);
  const r2 = calculateCvssV4(v2);
  assert.strictEqual(r2.score, 9.3);
  assert.strictEqual(r2.severity, 'Critical');

  // Test 3: Adjacent Vector High 8.7
  const v3 = parseCvss4Vector('CVSS:4.0/AV:A/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N');
  assert.ok(v3);
  const r3 = calculateCvssV4(v3);
  assert.strictEqual(r3.score, 8.7);
  assert.strictEqual(r3.severity, 'High');

  // Test 4: Local Vector High 8.7
  const v4 = parseCvss4Vector('CVSS:4.0/AV:L/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N');
  assert.ok(v4);
  const r4 = calculateCvssV4(v4);
  assert.strictEqual(r4.score, 8.7);
  assert.strictEqual(r4.severity, 'High');

  // Test 5: Low confidentiality only -> Medium 6.9
  const v5 = parseCvss4Vector('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:L/VI:N/VA:N/SC:N/SI:N/SA:N');
  assert.ok(v5);
  const r5 = calculateCvssV4(v5);
  assert.strictEqual(r5.score, 6.9);
  assert.strictEqual(r5.severity, 'Medium');

  // Test 6: Zero impact -> None 0.0
  const v6 = parseCvss4Vector('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:N/VI:N/VA:N/SC:N/SI:N/SA:N');
  assert.ok(v6);
  const r6 = calculateCvssV4(v6);
  assert.strictEqual(r6.score, 0.0);
  assert.strictEqual(r6.severity, 'None');
});

test('CVSS v4.0 Edge Cases & Vector Parsing Robustness', () => {
  // Edge Case 1: Surrounding quotes and markdown backticks
  const q1 = parseCvss4Vector('`CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N`');
  assert.ok(q1);
  assert.strictEqual(calculateCvssV4(q1).score, 9.3);

  const q2 = parseCvss4Vector('"CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N"');
  assert.ok(q2);
  assert.strictEqual(calculateCvssV4(q2).score, 9.3);

  // Edge Case 2: Full URL with hash fragment
  const url1 = parseCvss4Vector('https://www.first.org/cvss/calculator/4.0#CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N');
  assert.ok(url1);
  assert.strictEqual(calculateCvssV4(url1).score, 9.3);

  // Edge Case 3: Lowercase and mixed-case vectors
  const lower = parseCvss4Vector('cvss:4.0/av:n/ac:l/at:n/pr:n/ui:n/vc:h/vi:h/va:h/sc:n/si:n/sa:n');
  assert.ok(lower);
  assert.strictEqual(calculateCvssV4(lower).score, 9.3);

  // Edge Case 4: Vector with trailing slashes, spaces, or semicolons
  const trailing = parseCvss4Vector('  CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/;  ');
  assert.ok(trailing);
  assert.strictEqual(calculateCvssV4(trailing).score, 9.3);

  // Edge Case 5: Omitted Subsequent System impact (defaults to N)
  const omittedSubsequent = parseCvss4Vector('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H');
  assert.ok(omittedSubsequent);
  assert.strictEqual(omittedSubsequent.SC, 'N');
  assert.strictEqual(omittedSubsequent.SI, 'N');
  assert.strictEqual(omittedSubsequent.SA, 'N');
  assert.strictEqual(calculateCvssV4(omittedSubsequent).score, 9.3);

  // Edge Case 6: Extra/Threat metrics appended to vector (e.g. /E:A/CR:H)
  const extraMetrics = parseCvss4Vector('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N/E:A/CR:H');
  assert.ok(extraMetrics);
  assert.strictEqual(calculateCvssV4(extraMetrics).score, 9.3);

  // Edge Case 7: Invalid metric value returns null
  assert.strictEqual(parseCvss4Vector('CVSS:4.0/AV:INVALID/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N'), null);
  assert.strictEqual(parseCvss4Vector('CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:Z/VI:H/VA:H/SC:N/SI:N/SA:N'), null);

  // Edge Case 8: Null, empty, non-string input returns null
  assert.strictEqual(parseCvss4Vector(''), null);
  assert.strictEqual(parseCvss4Vector(null), null);
  assert.strictEqual(parseCvss4Vector(undefined), null);
  assert.strictEqual(parseCvss4Vector('random text without slash'), null);

  // Edge Case 9: Percent-encoded vector strings (e.g. from URLs or API parameters)
  const encoded = parseCvss4Vector('CVSS%3A4.0%2FAV%3AN%2FAC%3AL%2FAT%3AN%2FPR%3AN%2FUI%3AN%2FVC%3AH%2FVI%3AH%2FVA%3AH%2FSC%3AN%2FSI%3AN%2FSA%3AN');
  assert.ok(encoded);
  assert.strictEqual(calculateCvssV4(encoded).score, 9.3);
});
