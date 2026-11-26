// ptk-frontend/src/tests/scans-metrics-option-a.test.mjs
// Test suite for ScansMetrics Option A - Horizontal Segmented Severity Distribution

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('ScansMetrics Option A — Severity Distribution & Operations Telemetry', () => {
  const filePath = path.resolve('src/app/dashboard/scans/scans-metrics.tsx');
  const source = fs.readFileSync(filePath, 'utf-8');

  test('Data Integrity: totalFindings strictly equals the sum of categorized severities', () => {
    // Verify aggregation formula in findingsSummary
    assert.match(
      source,
      /const\s+lowAndInfo\s*=\s*low\s*\+\s*info/,
      'lowAndInfo must sum low and info categories'
    );
    assert.match(
      source,
      /const\s+totalFindings\s*=\s*critical\s*\+\s*high\s*\+\s*medium\s*\+\s*lowAndInfo/,
      'totalFindings must strictly equal critical + high + medium + lowAndInfo'
    );
  });

  test('Data Integrity: Unclassified legacy scan counts are attributed to info rather than dropped', () => {
    assert.match(
      source,
      /else\s+if\s+\(\(s\.findings_count\s*\|\|\s*0\)\s*>\s*0\)\s*\{\s*\n?\s*\/\/[^\n]*\n?\s*info\s*\+=\s*s\.findings_count\s*\|\|\s*0;/,
      'Legacy scans without findings_by_severity cache must attribute findings to info to avoid sum discrepancy'
    );
  });

  test('Design Requirements: Prominent Total Findings and Secondary High/Critical Risk Indicator', () => {
    assert.match(
      source,
      /\{findingsSummary\.totalFindings\}[\s\S]*?Total Findings/i,
      'Must display total finding count prominently with Total Findings label'
    );
    assert.match(
      source,
      /findingsSummary\.critical\s*>\s*0[\s\S]*?Critical[\s\S]*?findingsSummary\.high\s*>\s*0[\s\S]*?High Risk/i,
      'Must display secondary risk indicator for Critical/High findings'
    );
  });

  test('Design Requirements: Proportional Horizontal Segmented Bar with specified color tokens', () => {
    // Critical: rose/red
    assert.match(source, /bg-rose-500/, 'Critical segment must use rose-500 (rose/red)');
    // High: amber/orange
    assert.match(source, /bg-orange-500/, 'High segment must use orange-500 (amber/orange)');
    // Medium: yellow/ochre
    assert.match(source, /bg-amber-400/, 'Medium segment must use amber-400 (yellow/ochre)');
    // Low and Info: restrained slate/blue
    assert.match(source, /bg-slate-400/, 'Low & Info segment must use slate-400 (restrained slate/blue)');
  });

  test('Design Requirements: Zero total findings handled safely without NaN or broken segments', () => {
    assert.match(
      source,
      /findingsSummary\.totalFindings\s*===\s*0\s*\?[\s\S]*?rounded-full bg-\[var\(--border-default\)\]\/40/,
      'Must render neutral track when total findings is 0'
    );
  });

  test('Design Requirements: Full unclipped severity labels with whitespace-nowrap and no truncated labels', () => {
    assert.match(source, /whitespace-nowrap[\s\S]*?Critical/, 'Critical label must have whitespace-nowrap');
    assert.match(source, /whitespace-nowrap[\s\S]*?High/, 'High label must have whitespace-nowrap');
    assert.match(source, /whitespace-nowrap[\s\S]*?Medium/, 'Medium label must have whitespace-nowrap');
    assert.match(source, /whitespace-nowrap[\s\S]*?Low &amp; Info/, 'Low & Info label must have whitespace-nowrap');
    assert.doesNotMatch(source, /Medium R\.\.\./, 'Must not contain truncated Medium R... label');
  });

  test('Separation of Concerns: Scan duration and failed scan health relocated to Column 1', () => {
    // Column 1 must contain execution duration and failure status
    const col1Chunk = source.substring(
      source.indexOf('── COL 1:'),
      source.indexOf('── COL 2:')
    );
    assert.match(
      col1Chunk,
      /findingsSummary\.avgDurationLabel/,
      'Column 1 (Status Distribution) must host average scan duration'
    );
    assert.match(
      col1Chunk,
      /findingsSummary\.failedCount/,
      'Column 1 (Status Distribution) must host failed count / health status'
    );

    // Column 3 must NOT contain the execution duration or failed scans footer
    const col3Chunk = source.substring(source.indexOf('── COL 3:'));
    assert.doesNotMatch(
      col3Chunk,
      /findingsSummary\.avgDurationLabel/,
      'Column 3 (Security Exposure) must not contain average scan duration'
    );
    assert.doesNotMatch(
      col3Chunk,
      /findingsSummary\.failedCount/,
      'Column 3 (Security Exposure) must not contain failed scan triage count'
    );
  });
});
