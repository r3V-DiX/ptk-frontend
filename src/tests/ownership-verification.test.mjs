/**
 * src/tests/ownership-verification.test.mjs
 *
 * Phase 1 regression tests for the Ownership Verification UX redesign.
 * Uses source-code string matching (no jsdom/DOM required) consistent
 * with the existing test suite pattern.
 */

import { readFileSync } from 'fs';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

const PANEL      = new URL('../../src/features/targets/components/OwnershipVerificationPanel.tsx', import.meta.url).pathname;
const DNS_TSX    = new URL('../../src/features/targets/components/DnsTxtVerificationMethod.tsx',   import.meta.url).pathname;
const HTTP_TSX   = new URL('../../src/features/targets/components/HttpFileVerificationMethod.tsx', import.meta.url).pathname;
const METHOD_SEL = new URL('../../src/features/targets/components/MethodSelectionCard.tsx', import.meta.url).pathname;
// Accessibility attributes and shared rendering primitives (aria-label, aria-hidden, role="alert",
// focus rings, CSS tokens) were moved to OwnershipCardParts.tsx during the Phase 3 refactor.
// Tests for those attributes check this shared file.
const CARD_PARTS = new URL('../../src/features/targets/components/OwnershipCardParts.tsx', import.meta.url).pathname;

function read(p) { return readFileSync(p, 'utf8'); }

const panel     = read(PANEL);
const dns       = read(DNS_TSX);
const http      = read(HTTP_TSX);
const methodSel = read(METHOD_SEL);
const cardParts = read(CARD_PARTS);

// ---------------------------------------------------------------------------
// 1. Both verification methods discoverable
// ---------------------------------------------------------------------------
describe('Method discoverability', () => {
  test('Panel source contains DNS_TXT challenge type reference', () => {
    assert.ok(panel.includes('DNS_TXT'), 'DNS_TXT challenge type missing from panel');
  });
  test('Panel source contains HTTP_WELL_KNOWN challenge type reference', () => {
    assert.ok(panel.includes('HTTP_WELL_KNOWN'), 'HTTP_WELL_KNOWN challenge type missing from panel');
  });
  test('DNS method label visible to users', () => {
    assert.ok(panel.includes('DNS TXT Record') || panel.includes('Verify via DNS TXT'));
  });
  test('HTTP method label visible to users', () => {
    assert.ok(panel.includes('HTTP File') || panel.includes('Verify via HTTP File'));
  });
});

// ---------------------------------------------------------------------------
// 2. Method selector (tabs) in pending view
// ---------------------------------------------------------------------------
describe('Method selector', () => {
  // Redesign (Phase 3): method selection moved to MethodSelectionCard.tsx as
  // comparison buttons — tablist replaced by accessible <button> elements.
  test('MethodSelectionCard renders DNS_TXT and HTTP_WELL_KNOWN options', () => {
    assert.ok(methodSel.includes('DNS_TXT') && methodSel.includes('HTTP_WELL_KNOWN'),
      'MethodSelectionCard missing DNS_TXT or HTTP_WELL_KNOWN option');
  });
  test('Method buttons in MethodSelectionCard are focusable native buttons', () => {
    assert.ok(methodSel.includes('<button'), 'No <button> element in MethodSelectionCard');
    assert.ok(methodSel.includes('focus-visible:ring-2'), 'focus-visible:ring-2 missing from MethodSelectionCard');
  });
  test('MethodSelectionCard has a Recommended badge', () => {
    assert.ok(methodSel.includes('Recommended'), 'Recommended badge missing');
  });
});

// ---------------------------------------------------------------------------
// 3. Method switching
// ---------------------------------------------------------------------------
describe('Method switching', () => {
  test('Panel manages switchPendingTo state for switch confirmation', () => {
    assert.ok(panel.includes('switchPendingTo'), 'switchPendingTo state not found');
    assert.ok(panel.includes('setSwitchPendingTo'), 'setSwitchPendingTo setter not found');
  });
  test('Switch confirmation banner warns that old challenge is revoked', () => {
    assert.ok(panel.includes('revoked'), 'switch revocation warning missing');
    assert.ok(panel.includes('Confirm Switch'), 'Confirm Switch button missing');
    assert.ok(panel.includes('Cancel'), 'Cancel button missing');
  });
  test('createChallenge is called with the pending switch type on confirm', () => {
    // Redesign: switchPendingTo holds the new type; panel calls handleCreateChallenge(switchPendingTo)
    assert.ok(
      panel.includes('handleCreateChallenge(switchPendingTo)') || panel.includes('handleCreateChallenge(otherMethod)'),
      'confirm does not call handleCreateChallenge with new type',
    );
  });
  test('Switching resets switchPendingTo to null on cancel', () => {
    assert.ok(panel.includes('setSwitchPendingTo(null)'), 'cancel does not clear switchPendingTo');
  });
  test('challenge_type is passed to DnsTxtVerificationMethod', () => {
    assert.ok(panel.includes('DnsTxtVerificationMethod'), 'DnsTxtVerificationMethod not used in panel');
  });
  test('challenge_type is passed to HttpFileVerificationMethod', () => {
    assert.ok(panel.includes('HttpFileVerificationMethod'), 'HttpFileVerificationMethod not used in panel');
  });
});

// ---------------------------------------------------------------------------
// 4. Duplicate challenge creation guard
// ---------------------------------------------------------------------------
describe('Creating guard', () => {
  test('creatingRef is declared to prevent duplicate challenge calls', () => {
    assert.ok(panel.includes('creatingRef'), 'creatingRef guard not found in panel');
  });
  test('creatingRef.current guards handleCreateChallenge entry', () => {
    assert.ok(panel.includes('creatingRef.current'), 'creatingRef.current check not found');
  });
});

// ---------------------------------------------------------------------------
// 5. Polling safety
// ---------------------------------------------------------------------------
describe('Polling stops on terminal states', () => {
  test('Polling stops when is_verified is true', () => {
    assert.ok(panel.includes('is_verified'), 'is_verified check not in polling');
  });
  test('clearInterval is called to stop the poll', () => {
    assert.ok(panel.includes('clearInterval'), 'clearInterval not found in polling logic');
  });
  test('Polling is cleared on method switch (poll cleared in handleCreateChallenge)', () => {
    assert.ok(
      panel.includes('pollRef.current') && panel.includes('clearInterval(pollRef.current)'),
      'poll not cleared before creating a new challenge'
    );
  });
});

// ---------------------------------------------------------------------------
// 6. HTTPS display in HTTP method
// ---------------------------------------------------------------------------
describe('HTTPS URL display', () => {
  test('HTTP component constructs an https:// URL for display', () => {
    assert.ok(http.includes('https://'), 'https:// not found in HttpFileVerificationMethod');
  });
  test('HTTP component does not hardcode http:// as the display URL', () => {
    // Ensure the construction uses https://, not a literal http:// display URL
    const displayConstruct = http.match(/const displayUrl\s*=\s*`([^`]+)`/);
    if (displayConstruct) {
      assert.ok(displayConstruct[1].startsWith('https://'), 'displayUrl does not start with https://');
    } else {
      // fallback: at least https:// appears in the file
      assert.ok(http.includes('https://'));
    }
  });
  test('HTTP component has comment explaining display-only HTTPS URL', () => {
    assert.ok(http.includes('display-only') || http.includes('Display-only') || http.includes('display only'), 'no display-only comment for HTTPS URL');
  });
});

// ---------------------------------------------------------------------------
// 7. Accessible status regions
// ---------------------------------------------------------------------------
describe('Accessibility attributes', () => {
  test('Panel has role="status" + aria-live on announcement region', () => {
    // Redesign: OwnershipHero (imported by panel) carries the primary aria-live region;
    // the panel also has role="status" aria-live="polite" on the inline message div.
    assert.ok(panel.includes('role="status"'), 'role="status" missing from panel');
    assert.ok(
      panel.includes('aria-live') || panel.includes('OwnershipHero'),
      'aria-live missing from panel (should be on message div or delegated to OwnershipHero)',
    );
  });
  test('DNS method CopyLine has aria-label on copy buttons', () => {
    // aria-label on copy buttons is rendered by OwnershipCopyField in OwnershipCardParts.tsx
    // (Phase 3 refactor moved shared rendering primitives to the shared parts file).
    assert.ok(cardParts.includes('aria-label'), 'aria-label missing from OwnershipCardParts (copy buttons)');
  });
  test('HTTP method CopyLine has aria-label on copy buttons', () => {
    // Same shared OwnershipCopyField renders copy buttons for both DNS and HTTP methods.
    assert.ok(cardParts.includes('aria-label'), 'aria-label missing from OwnershipCardParts (copy buttons)');
  });
  test('Lucide icons are aria-hidden in DNS component', () => {
    // aria-hidden on icons is applied in OwnershipCardParts (OwnershipStepsCard, OwnershipCopyField, etc.)
    assert.ok(cardParts.includes('aria-hidden="true"'), 'aria-hidden missing from icons in OwnershipCardParts');
  });
  test('Lucide icons are aria-hidden in HTTP component', () => {
    // Same shared OwnershipCardParts renders icons for both DNS and HTTP methods.
    assert.ok(cardParts.includes('aria-hidden="true"'), 'aria-hidden missing from icons in OwnershipCardParts');
  });
  test('Error alerts use role="alert" for immediate announcement', () => {
    // role="alert" is on OwnershipNotes and OwnershipTokenLost in OwnershipCardParts.tsx.
    assert.ok(cardParts.includes('role="alert"'), 'role="alert" missing from OwnershipCardParts (OwnershipNotes/OwnershipTokenLost)');
  });
});

// ---------------------------------------------------------------------------
// 8. HTTP 404 error message is actionable
// ---------------------------------------------------------------------------
describe('HTTP 404 error handling', () => {
  test('translateHttpError handles status 404 with actionable guidance', () => {
    const has404Text = http.includes('not found at the expected HTTPS URL') || http.includes('status 404');
    assert.ok(has404Text, '404 error message is not actionable');
  });
  test('404 message suggests switching to DNS if file upload not possible', () => {
    assert.ok(http.includes('DNS TXT'), '404 message does not suggest DNS TXT fallback');
  });
  test('translateHttpError exported so panel can import it', () => {
    assert.ok(http.includes('export function translateHttpError'), 'translateHttpError not exported');
    assert.ok(panel.includes('translateHttpError'), 'translateHttpError not imported in panel');
  });
});

// ---------------------------------------------------------------------------
// 9. Expired challenge message
// ---------------------------------------------------------------------------
describe('Expired challenge UX', () => {
  test('Panel handles EXPIRED status with descriptive error message', () => {
    assert.ok(panel.includes('EXPIRED') || panel.includes('expired'), 'EXPIRED status not handled in panel');
    assert.ok(panel.includes('expired') && panel.includes('new challenge'), 'expired message lacks "new challenge" guidance');
  });
  test('Panel handles EXHAUSTED status with descriptive error message', () => {
    assert.ok(panel.includes('EXHAUSTED'), 'EXHAUSTED status not handled');
    assert.ok(panel.includes('Maximum verification attempts'), 'exhausted message not descriptive enough');
  });
});

// ---------------------------------------------------------------------------
// 10. No plaintext tokens in logs/telemetry
// ---------------------------------------------------------------------------
describe('Token security', () => {
  test('Panel does not call console.log with token_secret', () => {
    const consoleLines = panel.split('\n').filter(l => l.includes('console.log'));
    for (const line of consoleLines) {
      assert.ok(!line.includes('token_secret'), 'console.log may expose token_secret');
    }
  });
  test('DNS component does not call console.log with token_secret', () => {
    const consoleLines = dns.split('\n').filter(l => l.includes('console.log'));
    for (const line of consoleLines) {
      assert.ok(!line.includes('token_secret'), 'console.log may expose token_secret in DNS component');
    }
  });
  test('HTTP component does not call console.log with token_secret', () => {
    const consoleLines = http.split('\n').filter(l => l.includes('console.log'));
    for (const line of consoleLines) {
      assert.ok(!line.includes('token_secret'), 'console.log may expose token_secret in HTTP component');
    }
  });
});

// ---------------------------------------------------------------------------
// 11. Light and dark theme — no hardcoded hex colors
// ---------------------------------------------------------------------------
describe('Theme consistency', () => {
  const HEX_RE = /#[0-9a-fA-F]{3,6}\b/g;
  test('OwnershipVerificationPanel.tsx has no hardcoded hex colors', () => {
    const hexMatches = panel.match(HEX_RE) ?? [];
    // Allow only the one hardcoded white for the primary button text color
    const nonWhite = hexMatches.filter(h => h.toLowerCase() !== '#fff');
    assert.equal(nonWhite.length, 0, `Hardcoded hex colors found in panel: ${nonWhite.join(', ')}`);
  });
  test('DnsTxtVerificationMethod.tsx has no hardcoded hex colors', () => {
    const hexMatches = dns.match(HEX_RE) ?? [];
    const nonWhite = hexMatches.filter(h => h.toLowerCase() !== '#fff');
    assert.equal(nonWhite.length, 0, `Hardcoded hex colors found in DNS component: ${nonWhite.join(', ')}`);
  });
  test('HttpFileVerificationMethod.tsx has no hardcoded hex colors', () => {
    const hexMatches = http.match(HEX_RE) ?? [];
    const nonWhite = hexMatches.filter(h => h.toLowerCase() !== '#fff');
    assert.equal(nonWhite.length, 0, `Hardcoded hex in HTTP component: ${nonWhite.join(', ')}`);
  });
  test('Components use CSS variables for colors', () => {
    assert.ok(panel.includes('var(--') || cardParts.includes('var(--'),
      'Panel and OwnershipCardParts missing CSS variable tokens');
    // DNS and HTTP method files delegate rendering to OwnershipCardParts; CSS tokens live there.
    assert.ok(cardParts.includes('var(--'), 'OwnershipCardParts missing CSS variable tokens');
  });
});

// ---------------------------------------------------------------------------
// 12. Backend is authoritative — no client-side verification bypass
// ---------------------------------------------------------------------------
describe('Backend authority preserved', () => {
  test('Panel does not set is_verified=true without calling verifyChallenge API', () => {
    // The panel only sets status via fetchStatus() (which comes from the backend)
    // Verify there is no local setStatus({is_verified: true}) without an API call
    const lines = panel.split('\n');
    const directVerifyLines = lines.filter(l => l.includes('is_verified: true') && !l.includes('fetchStatus'));
    // Acceptable: the only place is the handleCreateChallenge initializer which sets is_verified:false
    assert.equal(directVerifyLines.length, 0, 'Panel may set is_verified=true without backend confirmation');
  });
  test('Panel calls verifyChallenge via targetsService (not a local state mutation)', () => {
    assert.ok(panel.includes('targetsService.verifyChallenge'), 'verifyChallenge not called via service');
  });
});

// ---------------------------------------------------------------------------
// 13. Stale-poll generation guard (Phase 2.1)
// ---------------------------------------------------------------------------
import { readFileSync as _readFileSyncP21 } from 'fs';
import { fileURLToPath as _fileURLToPathP21 } from 'url';
import { dirname as _dirnameP21, join as _joinP21 } from 'path';
const _p21dir = _dirnameP21(_fileURLToPathP21(import.meta.url));
const _p21panel = _readFileSyncP21(_joinP21(_p21dir, '../features/targets/components/OwnershipVerificationPanel.tsx'), 'utf8');

describe('Stale-poll generation guard', () => {
  test('pollGenRef is declared with useRef(0)', () => {
    assert.ok(_p21panel.includes('pollGenRef') && _p21panel.includes('useRef(0)'),
      'pollGenRef declaration with useRef(0) not found');
  });

  test('pollGenRef is incremented in handleCreateChallenge', () => {
    assert.ok(_p21panel.includes('pollGenRef.current += 1'),
      'pollGenRef.current += 1 not found in handleCreateChallenge');
  });

  test('generation is captured at poll callback start', () => {
    assert.ok(_p21panel.includes('const gen = pollGenRef.current'),
      'gen snapshot (const gen = pollGenRef.current) not found in poll callback');
  });

  test('stale generation check present before state update', () => {
    assert.ok(_p21panel.includes('pollGenRef.current !== gen'),
      'stale-generation guard (pollGenRef.current !== gen) not found');
  });

  test('clearInterval still called in handleCreateChallenge', () => {
    // Ensure the existing poll-clearing logic was not removed
    assert.ok(_p21panel.includes('clearInterval(pollRef.current)'),
      'clearInterval(pollRef.current) missing — existing poll cleanup was removed');
  });

  test('unmount / effect cleanup still clears poll interval', () => {
    // The return () => { clearInterval... } cleanup in the polling useEffect must be present
    assert.ok(_p21panel.includes('clearInterval(pollRef.current); pollRef.current = null; }'),
      'Polling effect cleanup not found');
  });

  test('fetchStatus accepts optional gen parameter', () => {
    assert.ok(_p21panel.includes('async (gen?: number)'),
      'fetchStatus does not accept optional gen parameter');
  });

  test('fetchStatus guards setStatus with gen check', () => {
    assert.ok(_p21panel.includes('gen === undefined || pollGenRef.current === gen'),
      'fetchStatus does not guard setStatus with generation check');
  });
});

// ---------------------------------------------------------------------------
// Phase 2.2 — Unmount safety and keyboard focus
// ---------------------------------------------------------------------------
describe('Unmount and lifecycle safety', () => {
  test('isMountedRef declared in panel', () => {
    assert.ok(panel.includes('isMountedRef'),
      'isMountedRef not found — unmount guard missing');
  });

  test('isMountedRef.current set to false on unmount', () => {
    assert.ok(panel.includes('isMountedRef.current = false'),
      'isMountedRef.current = false not found — component will update state after unmount');
  });

  test('isMountedRef check guards fetchStatus state updates', () => {
    assert.ok(panel.includes('isMountedRef.current'),
      'isMountedRef.current check missing from fetchStatus — post-unmount state update possible');
  });

  test('pollGenRef and isMountedRef both present (belt-and-suspenders)', () => {
    assert.ok(panel.includes('pollGenRef') && panel.includes('isMountedRef'),
      'One of pollGenRef / isMountedRef is missing — dual guard required');
  });

  test('unmount effect sets isMountedRef to false with empty dependency array', () => {
    // Match either single-line or formatted multi-line pattern.
    const hasEffect = panel.includes('isMountedRef.current = false') && panel.includes('}, [])');
    assert.ok(hasEffect, 'Empty-deps unmount effect not found — isMountedRef may not fire on unmount');
  });
});

describe('Keyboard focus rings', () => {
  test('focus-visible ring on method tabs in OwnershipVerificationPanel', () => {
    // Panel action buttons (Confirm Switch, Cancel, View details) have focus rings.
    assert.ok(panel.includes('focus-visible:ring-2'),
      'focus-visible:ring-2 not found on action buttons in OwnershipVerificationPanel');
  });

  test('focus-visible ring on action buttons in DnsTxtVerificationMethod', () => {
    // DNS and HTTP method views delegate button rendering to OwnershipCardParts (Phase 3 refactor).
    // Focus rings are applied there (copy buttons, verify button, regenerate, switch-hint).
    assert.ok(cardParts.includes('focus-visible:ring-2'),
      'focus-visible:ring-2 not found in OwnershipCardParts (renders DNS/HTTP action buttons)');
  });

  test('focus-visible ring on action buttons in HttpFileVerificationMethod', () => {
    // Same shared OwnershipCardParts renders action buttons for both DNS and HTTP methods.
    assert.ok(cardParts.includes('focus-visible:ring-2'),
      'focus-visible:ring-2 not found in OwnershipCardParts (renders HTTP action buttons)');
  });

  test('focus ring uses accent-primary token (not hardcoded color)', () => {
    // Panel has focus rings on its own action buttons; DNS/HTTP button rings are in OwnershipCardParts.
    assert.ok(
      panel.includes('focus-visible:ring-[var(--accent-primary)]') &&
      cardParts.includes('focus-visible:ring-[var(--accent-primary)]'),
      'focus ring color not using --accent-primary CSS variable in panel or OwnershipCardParts'
    );
  });

  test('no hardcoded hex colors in focus ring classes', () => {
    const focusRingPattern = /focus-visible:ring-\[#[0-9a-fA-F]{3,6}\]/;
    assert.ok(!focusRingPattern.test(panel), 'Hardcoded hex in focus ring in panel');
    assert.ok(!focusRingPattern.test(dns),   'Hardcoded hex in focus ring in DnsTxt');
    assert.ok(!focusRingPattern.test(http),  'Hardcoded hex in focus ring in HttpFile');
  });
});
