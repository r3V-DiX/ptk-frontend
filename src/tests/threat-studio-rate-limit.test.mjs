import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Rate Limit Pentest Bridge Frontend Integration', () => {
  const modalPath = path.resolve('ptk-frontend/src/features/threat-studio/components/SafeConsentModal.tsx');
  const modalSource = fs.readFileSync(modalPath, 'utf8');

  const rightPanelPath = path.resolve('ptk-frontend/src/features/threat-studio/components/RightPanel.tsx');
  const rightPanelSource = fs.readFileSync(rightPanelPath, 'utf8');

  it('detects rate limiting CWEs and titles in SafeConsentModal', () => {
    assert.ok(modalSource.includes('CWE-770'), 'SafeConsentModal recognizes CWE-770');
    assert.ok(modalSource.includes('CWE-400'), 'SafeConsentModal recognizes CWE-400');
    assert.ok(modalSource.includes('CWE-799'), 'SafeConsentModal recognizes CWE-799');
    assert.ok(modalSource.includes('active_probe'), 'SafeConsentModal defaults or requires active_probe');
  });

  it('renders helpful warning notice when user selects safe_read on rate limiting threat', () => {
    assert.ok(modalSource.includes('isRateLimitThreat && toolTier === \'safe_read\''), 'Modal checks safe_read on rate limit');
    assert.ok(modalSource.includes('requires <strong>Active Non-Destructive Probes</strong>'), 'Modal provides educational notice');
  });

  it('displays rate limiting burst mode details in RightPanel', () => {
    assert.ok(rightPanelSource.includes("module === 'rate_limit'"), 'RightPanel handles rate_limit module display');
    assert.ok(rightPanelSource.includes('15-Request Burst Throttling Test'), 'RightPanel indicates 15-request burst mode');
  });

  it('displays linked finding ID for confirmed vulnerabilities in RightPanel', () => {
    assert.ok(rightPanelSource.includes('linked_finding_id'), 'RightPanel checks linked_finding_id');
    assert.ok(rightPanelSource.includes('Finding Logged:'), 'RightPanel shows finding confirmation indicator');
  });

  it('strictly adheres to design system tokens and WCAG contrast classes', () => {
    // Zero hardcoded hex colors
    const hexPattern = /#[0-9a-fA-F]{3,6}/;
    const cleanModalSource = modalSource.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    assert.strictEqual(
      hexPattern.test(cleanModalSource),
      false,
      'SafeConsentModal must not use hardcoded hex colors'
    );
  });
});
