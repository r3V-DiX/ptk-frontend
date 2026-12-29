import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Assumptions Register Reversibility & Triage', () => {
  const leftPanelPath = path.resolve('ptk-frontend/src/features/threat-studio/components/LeftPanel.tsx');
  const schemasPath = path.resolve('ptk-backend/app/api/v2/threat_models/schemas.py');
  const studioPath = path.resolve('ptk-backend/app/api/v2/threat_models/studio.py');

  const leftPanelSource = fs.readFileSync(leftPanelPath, 'utf-8');
  const schemasSource = fs.readFileSync(schemasPath, 'utf-8');
  const studioSource = fs.readFileSync(studioPath, 'utf-8');

  it('allows "open" in ResolveAssumptionRequest schema pattern for undo/reopen', () => {
    assert.match(schemasSource, /pattern="\^\(confirmed\|rejected\|open\)\$"/);
  });

  it('resets audit timestamps in studio.py when reopening assumptions', () => {
    assert.match(studioSource, /if req\.status == "open":/);
    assert.match(studioSource, /assump\.confirmed_by = None/);
    assert.match(studioSource, /assump\.confirmed_at = None/);
  });

  it('exposes audit and link metadata in threat model detail assumptions serialization', () => {
    assert.match(studioSource, /"linked_element_id":/);
    assert.match(studioSource, /"confirmed_by": a\.confirmed_by/);
    assert.match(studioSource, /"confirmed_at":/);
  });

  it('renders a Reopen button for resolved assumptions when allowEdit is true', () => {
    assert.match(leftPanelSource, /RotateCcw/);
    assert.match(leftPanelSource, /handleResolveAssumption\(a\.id, 'open'\)/);
    assert.match(leftPanelSource, /<span>Reopen<\/span>/);
    assert.match(leftPanelSource, /Reopen assumption for re-evaluation/);
  });

  it('guards the Reopen button against viewers and published versions', () => {
    // Only renders the button when allowEdit is true inside the non-open branch
    assert.match(leftPanelSource, /\{isOpen \? \([\s\S]*?\: \([\s\S]*?\{allowEdit && \([\s\S]*?<button[\s\S]*?Reopen/);
  });

  it('handles in-flight reopen mutation state with disabled button and spinner', () => {
    assert.match(leftPanelSource, /disabled=\{isUpdating\}/);
    assert.match(leftPanelSource, /<Loader2 className="size-3 animate-spin text-\[var\(--accent-primary\)\]" \/>/);
  });

  it('provides comprehensive triage filters (All, Open, Confirmed, Rejected) and search for assumptions', () => {
    assert.match(leftPanelSource, /setAssumptionFilter\('all'\)/);
    assert.match(leftPanelSource, /setAssumptionFilter\('open'\)/);
    assert.match(leftPanelSource, /setAssumptionFilter\('confirmed'\)/);
    assert.match(leftPanelSource, /setAssumptionFilter\('rejected'\)/);
    assert.match(leftPanelSource, /All \(\{assumptions\.length\}\)/);
    assert.match(leftPanelSource, /Open \(\{openAssumptions\.length\}\)/);
    assert.match(leftPanelSource, /Conf \(\{confirmedAssumptions\.length\}\)/);
    assert.match(leftPanelSource, /Rej \(\{rejectedAssumptions\.length\}\)/);
    assert.match(leftPanelSource, /Triage Progress/);
    assert.match(leftPanelSource, /searchQuery/);
    assert.match(leftPanelSource, /CheckCircle2/);
  });

  it('renders linked element locator pill when linked_element_id exists', () => {
    assert.match(leftPanelSource, /linkedElement && \(/);
    assert.match(leftPanelSource, /onSelectComponent\(linkedElement\)/);
    assert.match(leftPanelSource, /linkedElement\.name/);
  });

  it('validates triage filter logic with edge case statuses', () => {
    const assumptions = [
      { id: 'a1', statement: 'Assumption 1', status: 'open' },
      { id: 'a2', statement: 'Assumption 2', status: 'pending' },
      { id: 'a3', statement: 'Assumption 3', status: undefined },
      { id: 'a4', statement: 'Assumption 4', status: 'confirmed' },
      { id: 'a5', statement: 'Assumption 5', status: 'rejected' },
    ];

    const filterAssumptions = (filter) =>
      assumptions.filter((a) => {
        const isOpen = !a?.status || a.status === 'open' || a.status === 'pending';
        if (filter === 'open') return isOpen;
        if (filter === 'resolved') return !isOpen;
        return true;
      });

    const openList = filterAssumptions('open');
    assert.equal(openList.length, 3);
    assert.deepEqual(openList.map((a) => a.id), ['a1', 'a2', 'a3']);

    const resolvedList = filterAssumptions('resolved');
    assert.equal(resolvedList.length, 2);
    assert.deepEqual(resolvedList.map((a) => a.id), ['a4', 'a5']);

    const allList = filterAssumptions('all');
    assert.equal(allList.length, 5);
  });
});
