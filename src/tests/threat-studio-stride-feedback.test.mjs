import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: STRIDE Rule Engine & Assumptions Feedback Loop', () => {
  const rightPanelPath = path.resolve('ptk-frontend/src/features/threat-studio/components/RightPanel/RightPanel.tsx');
  const themePath = path.resolve('ptk-frontend/src/features/threat-studio/constants/theme.ts');
  const feedbackPath = path.resolve('ptk-backend/app/threat_modeling/analysis/stride_feedback.py');
  const studioPath = path.resolve('ptk-backend/app/api/v2/threat_models/studio.py');

  const rightPanelSource = [rightPanelPath, rightPanelPath.replace('RightPanel.tsx', 'inspectors/ComponentInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'inspectors/ThreatInspector.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/ThreatListSection.tsx'), rightPanelPath.replace('RightPanel.tsx', 'sections/AttackPathsSection.tsx')].map((p) => fs.readFileSync(p, 'utf-8')).join('\n');
  const themeSource = fs.readFileSync(themePath, 'utf-8');
  const feedbackSource = fs.readFileSync(feedbackPath, 'utf-8');
  const studioSource = fs.readFileSync(studioPath, 'utf-8');

  it('defines mitigated threat state with success tokens in theme.ts', () => {
    assert.match(themeSource, /mitigated:\s*\{/);
    assert.match(themeSource, /label:\s*'Mitigated by Control'/);
    assert.match(themeSource, /text-\[var\(--status-success\)\]/);
    assert.match(themeSource, /bg-\[var\(--status-success-bg\)\]/);
  });

  it('wires sync_threat_mitigations_for_assumption into resolve_assumption in studio.py', () => {
    assert.match(studioSource, /from app\.threat_modeling\.analysis\.stride_feedback import sync_threat_mitigations_for_assumption/);
    assert.match(studioSource, /impacted_threats = sync_threat_mitigations_for_assumption\(/);
    assert.match(studioSource, /"impacted_threats_count":/);
    assert.match(studioSource, /"impacted_threat_ids":/);
  });

  it('serializes residual_risk_score, data_flow_id, and status_reason in threat detail', () => {
    assert.match(studioSource, /"residual_risk_score":/);
    assert.match(studioSource, /"data_flow_id":/);
    assert.match(studioSource, /"status_reason":/);
  });

  it('implements empirical finding precedence safety rail in feedback engine', () => {
    assert.match(feedbackSource, /threat\.current_state == "tested_exploitable"/);
    assert.match(feedbackSource, /Safety rail triggered: empirical exploit on threat/);
  });

  it('handles negative risk hypothesis vs affirmative control resolution in feedback engine', () => {
    assert.match(feedbackSource, /def is_negative_risk_hypothesis/);
    assert.match(feedbackSource, /def is_mitigating_resolution/);
    assert.match(feedbackSource, /NEGATIVE_HYPOTHESIS_KEYWORDS/);
    assert.match(feedbackSource, /RULE_CONTROL_MAPPING/);
  });

  it('handles reopen revert from mitigated back to hypothesis with original risk score', () => {
    assert.match(feedbackSource, /if assumption\.status == "open":/);
    assert.match(feedbackSource, /threat\.current_state = "hypothesis"/);
    assert.match(feedbackSource, /threat\.residual_risk_score = threat\.inherent_risk_score/);
  });

  it('renders Control Mitigated by Assumption callout with ShieldCheck in RightPanel', () => {
    assert.match(rightPanelSource, /ShieldCheck/);
    assert.match(rightPanelSource, /isMitigated/);
    assert.match(rightPanelSource, /Control Mitigated by Assumption/);
    assert.match(rightPanelSource, /t\.status_reason/);
  });

  it('displays strikethrough inherent risk and green residual risk score on mitigated threats', () => {
    assert.match(rightPanelSource, /line-through text-\[var\(--text-muted\)\]/);
    assert.match(rightPanelSource, /t\.inherent_risk_score/);
    assert.match(rightPanelSource, /t\.residual_risk_score/);
    assert.match(rightPanelSource, /<span className="text-\[9\.5px\] uppercase font-semibold text-\[var\(--status-success\)\]/);
  });

  it('provides Mitigated filter pill and horizontal scroll padding in RightPanel', () => {
    assert.match(rightPanelSource, /mitigatedThreats = threats\.filter/);
    assert.match(rightPanelSource, /Mitigated \(\$\{mitigatedThreats\.length\}\)/);
    assert.match(rightPanelSource, /flex-wrap gap-1 pb-0\.5 px-0\.5/);
  });

  it('excludes mitigated threats from the Not Tested tab in RightPanel', () => {
    assert.match(rightPanelSource, /!\[.*?mitigated.*?\]\.includes\(t\.current_state\)/);
  });

  it('suppresses primary Verify with PTK CTA on already mitigated threats', () => {
    assert.match(rightPanelSource, /hasTarget && !isTestedNoFinding && !isExploitable && !isMitigated/);
  });
});
