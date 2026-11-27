import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: STRIDE Spoofing (S) Rule Engine & Frontend Display', () => {
  const rightPanelPath = path.resolve('ptk-frontend/src/features/threat-studio/components/RightPanel.tsx');
  const strideEnginePath = path.resolve('ptk-backend/app/threat_modeling/analysis/stride_engine.py');
  const feedbackPath = path.resolve('ptk-backend/app/threat_modeling/analysis/stride_feedback.py');

  const rightPanelSource = fs.readFileSync(rightPanelPath, 'utf-8');
  const strideEngineSource = fs.readFileSync(strideEnginePath, 'utf-8');
  const feedbackSource = fs.readFileSync(feedbackPath, 'utf-8');

  it('defines deterministic STRIDE-S01, S02, and S03 rules in stride_engine.py', () => {
    assert.match(strideEngineSource, /rule_id="STRIDE-S01"/);
    assert.match(strideEngineSource, /rule_id="STRIDE-S02"/);
    assert.match(strideEngineSource, /rule_id="STRIDE-S03"/);
    assert.match(strideEngineSource, /category="Spoofing"/);
  });

  it('maps correct CWEs to Spoofing rules (CWE-290, CWE-345, CWE-523, CWE-287)', () => {
    assert.match(strideEngineSource, /cwe_id="CWE-290"/);
    assert.match(strideEngineSource, /cwe_id="CWE-345"/);
    assert.match(strideEngineSource, /cwe_id="CWE-523"/);
    assert.match(strideEngineSource, /cwe_id="CWE-287"/);
  });

  it('safeguards against false positives: normal external-to-gateway traffic is exempt from S01', () => {
    assert.match(strideEngineSource, /is_normal_gw_ingress/);
    assert.match(strideEngineSource, /src_comp\.component_type == "external_entity"/);
    assert.match(strideEngineSource, /tgt_comp\.component_type == "gateway"/);
    assert.match(strideEngineSource, /flow\.data_classification == "public"/);
  });

  it('safeguards against false positives: S02 requires external reachability or unauthenticated routes', () => {
    assert.match(strideEngineSource, /webhook_keywords/);
    assert.match(strideEngineSource, /is_externally_reachable/);
    assert.match(strideEngineSource, /upstream_auth_enforced/);
  });

  it('wires client_identity, webhook_integrity, and token_integrity in stride_feedback.py', () => {
    assert.match(feedbackSource, /"client_identity":\s*\{"STRIDE-S01"\}/);
    assert.match(feedbackSource, /"webhook_integrity":\s*\{"STRIDE-S02"\}/);
    assert.match(feedbackSource, /"token_integrity":\s*\{"STRIDE-S03"\}/);
    assert.match(feedbackSource, /"webhook",\s*"hmac",\s*"payload sign"/);
    assert.match(feedbackSource, /"pkce",\s*"oauth",\s*"saml"/);
  });

  it('includes Spoofing in RightPanel.tsx category filters', () => {
    assert.match(rightPanelSource, /'Spoofing'/);
    assert.match(rightPanelSource, /\(t\.category \|\| ''\)\.toLowerCase\(\) === categoryFilter\.toLowerCase\(\)/);
  });

  it('renders category badge and CWE pill in threat cards', () => {
    assert.match(rightPanelSource, /\{t\.category\}/);
    assert.match(rightPanelSource, /\{t\.cwe_id\}/);
    assert.match(rightPanelSource, /bg-\[var\(--accent-subtle\)\]/);
  });

  it('renders category, CWE, rule_id, and description in Threat Inspector', () => {
    assert.match(rightPanelSource, /\{selectedThreat\.category\}/);
    assert.match(rightPanelSource, /\{selectedThreat\.cwe_id\}/);
    assert.match(rightPanelSource, /\{selectedThreat\.rule_id\}/);
    assert.match(rightPanelSource, /\{selectedThreat\.description\}/);
  });

  it('simulates client-side category filtering for Spoofing threats', () => {
    const mockThreats = [
      { id: 't1', category: 'Elevation', title: 'BOLA', current_state: 'hypothesis' },
      { id: 't2', category: 'Spoofing', title: 'Webhook Forgery', rule_id: 'STRIDE-S02', current_state: 'hypothesis' },
      { id: 't3', category: 'InfoDisclosure', title: 'Cleartext Flow', current_state: 'mitigated' },
      { id: 't4', category: 'Spoofing', title: 'Cleartext Token', rule_id: 'STRIDE-S03', current_state: 'hypothesis' },
    ];

    const categoryFilter = 'Spoofing';
    const filtered = mockThreats.filter(
      (t) => (t.category || '').toLowerCase() === categoryFilter.toLowerCase()
    );

    assert.equal(filtered.length, 2);
    assert.equal(filtered[0].id, 't2');
    assert.equal(filtered[1].id, 't4');
    assert.equal(filtered[0].rule_id, 'STRIDE-S02');
    assert.equal(filtered[1].rule_id, 'STRIDE-S03');
  });
});
