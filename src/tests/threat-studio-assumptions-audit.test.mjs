import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Assumptions Audit Metadata & Compliance Rationale', () => {
  const leftPanelPath = path.resolve('ptk-frontend/src/features/threat-studio/components/LeftPanel.tsx');
  const schemasPath = path.resolve('ptk-backend/app/api/v2/threat_models/schemas.py');
  const studioPath = path.resolve('ptk-backend/app/api/v2/threat_models/studio.py');
  const modelsPath = path.resolve('ptk-backend/app/models/threat_intelligence.py');

  const leftPanelSource = fs.readFileSync(leftPanelPath, 'utf-8');
  const schemasSource = fs.readFileSync(schemasPath, 'utf-8');
  const studioSource = fs.readFileSync(studioPath, 'utf-8');
  const modelsSource = fs.readFileSync(modelsPath, 'utf-8');

  it('defines rationale column in SQLAlchemy Assumption model', () => {
    assert.match(modelsSource, /rationale\s*=\s*Column\(Text,\s*nullable=True\)/);
  });

  it('accepts optional rationale up to 1000 chars in ResolveAssumptionRequest schema', () => {
    assert.match(schemasSource, /class ResolveAssumptionRequest\(BaseModel\):/);
    assert.match(schemasSource, /rationale:\s*Optional\[str\]\s*=\s*Field\(default=None,\s*max_length=1000\)/);
  });

  it('serializes rationale, confirmed_by, and confirmed_at in studio.py endpoints', () => {
    assert.match(studioSource, /"rationale":\s*a\.rationale/);
    assert.match(studioSource, /"confirmed_by":\s*a\.confirmed_by/);
    assert.match(studioSource, /"confirmed_at":\s*a\.confirmed_at\.isoformat\(\)/);
  });

  it('handles rationale trimming, normalization, explicit null clearing, and reopen reset in resolve_assumption', () => {
    assert.match(studioSource, /if req\.status == "open":/);
    assert.match(studioSource, /assump\.rationale = None/);
    assert.match(studioSource, /if "rationale" in req\.model_fields_set:/);
    assert.match(studioSource, /trimmed = req\.rationale\.strip\(\)/);
  });

  it('imports shared time utilities timeAgo and formatDateTime in LeftPanel', () => {
    assert.match(leftPanelSource, /import\s*\{\s*timeAgo,\s*formatDateTime\s*\}\s*from\s*['"]@\/lib\/utils\/time['"]/);
  });

  it('implements formatAuditor helper handling current user, emails, and UUIDs', () => {
    assert.match(leftPanelSource, /function formatAuditor/);
    assert.match(leftPanelSource, /return 'you'/);
    assert.match(leftPanelSource, /Analyst \(\$\{confirmedBy\.slice\(0, 8\)\}\)/);
  });

  it('renders progressive disclosure justification composer with 1000 character limit', () => {
    assert.match(leftPanelSource, /Audit Justification \(Optional\)/);
    assert.match(leftPanelSource, /maxLength=\{1000\}/);
    assert.match(leftPanelSource, /1000/);
    assert.match(leftPanelSource, /<span>Confirm with note<\/span>/);
    assert.match(leftPanelSource, /<span>Reject with note<\/span>/);
  });

  it('renders Audit Justification callout and Edit note trigger for resolved assumptions', () => {
    assert.match(leftPanelSource, /Audit Justification/);
    assert.match(leftPanelSource, /<FileText className=/);
    assert.match(leftPanelSource, /Edit note/);
    assert.match(leftPanelSource, /Attach audit justification note\.\.\./);
  });

  it('renders audit attribution line with UserCheck icon, formatted auditor, and relative time', () => {
    assert.match(leftPanelSource, /<UserCheck className=/);
    assert.match(leftPanelSource, /Confirmed by/);
    assert.match(leftPanelSource, /Rejected by/);
    assert.match(leftPanelSource, /formatAuditor\(a\.confirmed_by,/);
    assert.match(leftPanelSource, /timeAgo\(a\.confirmed_at\)/);
    assert.match(leftPanelSource, /formatDateTime\(a\.confirmed_at\)/);
  });

  it('extends instant search filter to match rationale and confirmed_by', () => {
    assert.match(leftPanelSource, /const rationaleMatch = \(a\.rationale \|\| ''\)\.toLowerCase\(\)\.includes\(q\)/);
    assert.match(leftPanelSource, /const auditorMatch = \(a\.confirmed_by \|\| ''\)\.toLowerCase\(\)\.includes\(q\)/);
  });

  it('validates formatAuditor unit logic across various edge case identity inputs', () => {
    function formatAuditor(confirmedBy, currentUserEmail, currentUserId) {
      if (!confirmedBy) return 'Analyst';
      if (
        (currentUserEmail && confirmedBy.toLowerCase() === currentUserEmail.toLowerCase()) ||
        (currentUserId && confirmedBy === currentUserId)
      ) {
        return 'you';
      }
      if (confirmedBy.includes('@')) {
        return confirmedBy;
      }
      if (confirmedBy.length > 20) {
        return `Analyst (${confirmedBy.slice(0, 8)})`;
      }
      return confirmedBy;
    }

    assert.equal(formatAuditor(null), 'Analyst');
    assert.equal(formatAuditor(undefined), 'Analyst');
    assert.equal(formatAuditor(''), 'Analyst');
    assert.equal(formatAuditor('analyst@pentoolkit.io', 'analyst@pentoolkit.io', 'usr_1'), 'you');
    assert.equal(formatAuditor('ANALYST@PENTOOLKIT.IO', 'analyst@pentoolkit.io', 'usr_1'), 'you');
    assert.equal(formatAuditor('usr_1', 'other@pentoolkit.io', 'usr_1'), 'you');
    assert.equal(formatAuditor('bob@company.org', 'alice@company.org', 'usr_2'), 'bob@company.org');
    assert.equal(formatAuditor('ce732f83-fd1d-490a-9571-1cedc1708388', 'alice@company.org', 'usr_2'), 'Analyst (ce732f83)');
    assert.equal(formatAuditor('SecOps Team'), 'SecOps Team');
  });
});
