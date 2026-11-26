/**
 * src/tests/ownership-tab-redesign.test.mjs
 *
 * Structural regression tests for the Phase 3 Ownership tab redesign.
 * Source-code string matching — no jsdom required.
 */

import { readFileSync, existsSync } from 'fs';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

const root = new URL('../../src/features/targets/components/', import.meta.url).pathname;
const svcRoot = new URL('../../src/features/targets/services/', import.meta.url).pathname;

function read(p) { return readFileSync(p, 'utf8'); }
function exists(p) { return existsSync(p); }

// Phase 3 refactor: shared rendering primitives (step <ol>, focus rings, aria attrs)
// moved to OwnershipCardParts.tsx.  Tests for those elements check the shared file.
const CARD_PARTS = root + 'OwnershipCardParts.tsx';

const PANEL      = root + 'OwnershipVerificationPanel.tsx';
const HERO       = root + 'OwnershipHero.tsx';
const DETAILS    = root + 'OwnershipChallengeDetails.tsx';
const HISTORY    = root + 'OwnershipHistory.tsx';
const METHOD_SEL = root + 'MethodSelectionCard.tsx';
const DNS        = root + 'DnsTxtVerificationMethod.tsx';
const HTTP       = root + 'HttpFileVerificationMethod.tsx';
const SVC_HIST   = svcRoot + 'targets.ownership-history.ts';

describe('Ownership tab redesign — structural', () => {
  test('OwnershipHero component file exists', () => {
    assert.ok(exists(HERO), 'OwnershipHero.tsx not found');
  });

  test('OwnershipChallengeDetails component file exists', () => {
    assert.ok(exists(DETAILS), 'OwnershipChallengeDetails.tsx not found');
  });

  test('OwnershipHistory component file exists', () => {
    assert.ok(exists(HISTORY), 'OwnershipHistory.tsx not found');
  });

  test('OwnershipHero has three status variants', () => {
    const hero = read(HERO);
    assert.ok(hero.includes("'unverified'") || hero.includes('"unverified"'), 'unverified variant missing');
    assert.ok(hero.includes("'pending'") || hero.includes('"pending"'), 'pending variant missing');
    assert.ok(hero.includes("'verified'") || hero.includes('"verified"'), 'verified variant missing');
  });

  test('OwnershipChallengeDetails has attempts dot row', () => {
    const d = read(DETAILS);
    assert.ok(d.includes('attempts'), 'attempts not referenced in OwnershipChallengeDetails');
    assert.ok(d.includes('Array.from') || d.includes('map('), 'dot row rendering not found');
  });

  test('OwnershipChallengeDetails has expiry countdown', () => {
    const d = read(DETAILS);
    assert.ok(d.includes('relativeExpiry') || d.includes('expires_at'), 'expiry countdown not found');
    assert.ok(d.includes('setInterval'), 'countdown interval not found');
  });

  test('DnsTxtVerificationMethod has numbered step list', () => {
    // DNS method delegates step rendering to OwnershipStepsCard in OwnershipCardParts.tsx (Phase 3 refactor).
    // The <ol> lives in OwnershipStepsCard; DNS passes its steps array to that shared component.
    const parts = read(CARD_PARTS);
    assert.ok(parts.includes('<ol'), 'numbered <ol> step list not found in OwnershipCardParts (OwnershipStepsCard)');
    // Confirm DNS component uses OwnershipStepsCard (not rendering its own ol).
    const d = read(DNS);
    assert.ok(d.includes('OwnershipStepsCard'), 'DNS method does not use OwnershipStepsCard for step list');
  });

  test('HttpFileVerificationMethod has numbered step list', () => {
    // HTTP method also delegates to OwnershipStepsCard in OwnershipCardParts.tsx.
    const parts = read(CARD_PARTS);
    assert.ok(parts.includes('<ol'), 'numbered <ol> step list not found in OwnershipCardParts (OwnershipStepsCard)');
    // Confirm HTTP component uses OwnershipStepsCard.
    const h = read(HTTP);
    assert.ok(h.includes('OwnershipStepsCard'), 'HTTP method does not use OwnershipStepsCard for step list');
  });

  test('OwnershipVerificationPanel imports WhatThisUnlocksCard', () => {
    const p = read(PANEL);
    assert.ok(p.includes('WhatThisUnlocksCard'), 'WhatThisUnlocksCard not used in panel');
  });

  test('challenge history service file exists with listOwnershipChallenges', () => {
    assert.ok(exists(SVC_HIST), 'targets.ownership-history.ts not found');
    const s = read(SVC_HIST);
    assert.ok(s.includes('listOwnershipChallenges'), 'listOwnershipChallenges not exported');
  });

  test('no hardcoded hex colors in new component files', () => {
    const hexPattern = /#[0-9a-fA-F]{3,6}(?![0-9a-fA-F])/;
    const allowed = /#fff/i; // white on accent-primary buttons is intentional
    for (const [name, path] of [['OwnershipHero', HERO], ['OwnershipChallengeDetails', DETAILS], ['OwnershipHistory', HISTORY], ['MethodSelectionCard', METHOD_SEL]]) {
      const src = read(path);
      const lines = src.split('\n').filter(l => hexPattern.test(l) && !allowed.test(l));
      assert.ok(lines.length === 0, `Unexpected hardcoded hex in ${name}:\n${lines.join('\n')}`);
    }
  });

  test('focus-visible ring preserved in redesigned panel', () => {
    // Panel has focus rings on its own action buttons (Confirm Switch, Cancel, View details).
    // OwnershipCardParts also carries focus rings on the copy, verify, and regenerate buttons.
    const p = read(PANEL);
    const parts = read(CARD_PARTS);
    assert.ok(p.includes('focus-visible:ring-2'), 'focus-visible:ring-2 missing from OwnershipVerificationPanel action buttons');
    assert.ok(parts.includes('focus-visible:ring-2'), 'focus-visible:ring-2 missing from OwnershipCardParts shared buttons');
  });

  test('OwnershipVerificationPanel is under 350 lines', () => {
    const lineCount = read(PANEL).split('\n').length;
    assert.ok(lineCount <= 350, `OwnershipVerificationPanel has ${lineCount} lines (max 350)`);
  });

  test('all Phase 2.1 guards preserved: pollGenRef and isMountedRef', () => {
    const p = read(PANEL);
    assert.ok(p.includes('pollGenRef'), 'pollGenRef missing from redesigned panel');
    assert.ok(p.includes('isMountedRef'), 'isMountedRef missing from redesigned panel');
  });

  test('creatingRef duplicate-click guard preserved', () => {
    const p = read(PANEL);
    assert.ok(p.includes('creatingRef'), 'creatingRef missing from redesigned panel');
  });
});
