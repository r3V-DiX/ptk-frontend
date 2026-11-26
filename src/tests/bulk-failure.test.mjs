// Path: src/tests/bulk-failure.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { describeFailure, failureCopyText, failureTitle, splitErrorCode } from '../app/dashboard/scans/bulk/[id]/bulk-failure.ts';

const name = (id) => `Tool ${id}`;

test('splitErrorCode separates a leading machine code and leaves the message untouched', () => {
  assert.deepEqual(splitErrorCode('SCAN_SSRF_BLOCKED: Scan target rejected at execution time (private address).'), {
    code: 'SCAN_SSRF_BLOCKED',
    text: 'Scan target rejected at execution time (private address).',
  });
  assert.deepEqual(splitErrorCode('Directory Fuzzer: wordlist missing'), { code: null, text: 'Directory Fuzzer: wordlist missing' });
  assert.deepEqual(splitErrorCode('  plain failure  '), { code: null, text: 'plain failure' });
  assert.equal(splitErrorCode('TIMEOUT: x').code, null, 'a single word is not treated as a code');
});

test('a failed scan reports its own error exactly as received', () => {
  const message = 'SCAN_SSRF_BLOCKED: Scan target rejected at execution time: resolves to a private address.';
  const [only] = describeFailure({ error: message }, 'failed', undefined, name);
  assert.equal(only.source, null);
  assert.equal(only.code, 'SCAN_SSRF_BLOCKED');
  assert.equal(only.raw, message);
  assert.equal(`${only.code}: ${only.text}`, message);
});

test('the scan error is ignored while the scan is not failed or cancelled', () => {
  assert.deepEqual(describeFailure({ error: 'stale' }, 'done', undefined, name), []);
  assert.deepEqual(describeFailure({ error: 'stale' }, 'running', undefined, name), []);
});

test('tool errors follow the scan error and carry the tool name', () => {
  const entries = describeFailure({ error: 'boom' }, 'failed', { ffuf: 'No wordlist found', nuclei: '' }, name);
  assert.equal(entries.length, 2, 'blank tool errors are dropped');
  assert.equal(entries[0].raw, 'boom');
  assert.equal(entries[1].source, 'Tool ffuf');
  assert.equal(entries[1].text, 'No wordlist found');
});

test('a completed target with a failing tool still lists the tool error', () => {
  const entries = describeFailure({}, 'done', { ffuf: 'No wordlist found' }, name);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].source, 'Tool ffuf');
});

test('missing, blank or non-string errors yield nothing instead of throwing', () => {
  assert.deepEqual(describeFailure({}, 'failed', undefined, name), []);
  assert.deepEqual(describeFailure({ error: '   ' }, 'failed', {}, name), []);
  assert.deepEqual(describeFailure({ error: null }, 'failed', { a: 7 }, name), []);
});

test('very long messages are kept whole', () => {
  const long = 'x'.repeat(5000);
  assert.equal(describeFailure({ error: long }, 'failed', undefined, name)[0].text.length, 5000);
});

test('failureTitle names the real state', () => {
  assert.equal(failureTitle('failed'), 'Scan failed');
  assert.equal(failureTitle('cancelled'), 'Scan cancelled');
  assert.equal(failureTitle('done'), 'Tool errors');
});

test('failureCopyText reproduces the reported messages', () => {
  const entries = describeFailure({ error: 'SCAN_SSRF_BLOCKED: blocked' }, 'failed', { ffuf: 'No wordlist' }, name);
  assert.equal(failureCopyText([{ heading: 'a.example.com', entries }]), 'a.example.com\nSCAN_SSRF_BLOCKED: blocked\nTool ffuf: No wordlist');
});
