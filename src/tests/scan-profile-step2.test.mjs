// src/tests/scan-profile-step2.test.mjs
// Authoritative automated test suite verifying Step 2 (Scan Profile) Redesign

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_DIR = path.resolve(__dirname, '..');

test('Step 2 (Scan Profile) Redesign & Integration Suite', async (t) => {
  const presetPickerPath = path.join(SRC_DIR, 'components/new-scan/components/PresetPicker.tsx');
  const newScanFormPath = path.join(SRC_DIR, 'components/new-scan/NewScanForm.tsx');
  const targetScopeCssPath = path.join(SRC_DIR, 'components/new-scan/target-scope.css');
  const profileMapPath = path.join(SRC_DIR, 'components/new-scan/components/ProfileMap.tsx');

  const presetPickerSource = fs.readFileSync(presetPickerPath, 'utf8');
  const newScanFormSource = fs.readFileSync(newScanFormPath, 'utf8');
  const targetScopeCssSource = fs.readFileSync(targetScopeCssPath, 'utf8');
  const profileMapSource = fs.readFileSync(profileMapPath, 'utf8');

  await t.test('1. Core Profiles: Quick, Standard (vuln), and Deep have correct tools and metadata', () => {
    // Quick
    assert.match(presetPickerSource, /id:\s*'quick'/);
    assert.match(presetPickerSource, /'httpx',\s*'headers',\s*'waf',\s*'cors',\s*'dmarc',\s*'dns'/);
    assert.match(presetPickerSource, /depthTag:\s*'FASTEST'/);

    // Standard (backend vuln)
    assert.match(presetPickerSource, /id:\s*'vuln'/);
    assert.match(presetPickerSource, /name:\s*'Standard'/);
    assert.match(presetPickerSource, /'nuclei',\s*'nikto',\s*'wpscan',\s*'waf'/);
    assert.match(presetPickerSource, /depthTag:\s*'BALANCED'/);
    assert.match(presetPickerSource, /badge:\s*'Recommended'/);

    // Deep
    assert.match(presetPickerSource, /id:\s*'deep'/);
    assert.match(presetPickerSource, /'nmap',\s*'nuclei',\s*'nikto',\s*'tlsinfo',\s*'headers',\s*'cors',\s*'waf',\s*'js_hunter'/);
    assert.match(presetPickerSource, /depthTag:\s*'DEEP'/);
  });

  await t.test('2. Specialized Presets: All 11 suites exist with valid IDs', () => {
    const expectedSpecialized = [
      'ssl_cert',
      'email',
      'recon',
      'api',
      'recon_v2',
      'network',
      'injection',
      'owasp',
      'cloud',
      'container',
      'adaptive',
    ];

    for (const sp of expectedSpecialized) {
      assert.ok(
        presetPickerSource.includes(`id: '${sp}'`),
        `Specialized preset ${sp} must be defined in PresetPicker.tsx`
      );
    }
  });

  await t.test('3. Advanced Configuration: isAdvOpen is TRUE by default', () => {
    assert.match(
      presetPickerSource,
      /const\s*\[isAdvOpen,\s*setIsAdvOpen\]\s*=\s*useState\(true\);/,
      'Advanced configuration must be open by default (useState(true))'
    );
  });

  await t.test('4. Modules & Behavior tab is completely removed', () => {
    assert.ok(
      !presetPickerSource.includes('Modules & Behavior'),
      'PresetPicker must NOT contain "Modules & Behavior" tab'
    );
    assert.ok(
      !presetPickerSource.includes('Non-destructive mode'),
      'PresetPicker must NOT contain hardcoded Non-destructive mode toggle'
    );
    assert.ok(
      !presetPickerSource.includes('Respect robots.txt'),
      'PresetPicker must NOT contain hardcoded Respect robots.txt toggle'
    );
    assert.ok(
      !presetPickerSource.includes('ScanBehaviorState'),
      'PresetPicker must NOT contain ScanBehaviorState interface'
    );
    assert.ok(
      !newScanFormSource.includes('ScanBehaviorState'),
      'NewScanForm must NOT import or use ScanBehaviorState'
    );
  });

  await t.test('5. Custom Profile: Sub-tab and Granular Options are fully implemented', () => {
    // Custom Profile tab in header
    assert.match(presetPickerSource, /Custom Profile/);
    assert.match(presetPickerSource, /Specialized Presets/);
    assert.match(presetPickerSource, /advSubTab === 'custom'/);

    // Category filters
    assert.match(presetPickerSource, /'all',\s*'Recon',\s*'Web App',\s*'Network',\s*'Crypto & Email'/);

    // Bulk selection controls
    assert.match(presetPickerSource, /Select All/);
    assert.match(presetPickerSource, /handleSelectAllCategory/);
    assert.match(presetPickerSource, /handleClearAllTools/);

    // Parameter configuration inspector
    assert.match(presetPickerSource, /cprof-cfg-col/);
    assert.match(presetPickerSource, /FieldView/);
    assert.match(presetPickerSource, /Reset Defaults/i);
    assert.match(presetPickerSource, /Optimal Built-in Defaults/);
  });

  await t.test('6. Custom Profile is available for all users (No admin block)', () => {
    assert.ok(
      !newScanFormSource.includes("!isPlatformAdmin && scanPreset === 'custom'"),
      'NewScanForm must NOT kick non-admins out of custom preset'
    );
    assert.ok(
      !newScanFormSource.includes("!isPlatformAdmin && rawInitPreset === 'custom'"),
      'NewScanForm must allow custom preset initialization for any user'
    );
  });

  await t.test('7. NewScanForm: Step pipeline directly advances to Review without ToolsStep detour', () => {
    // getSteps returns 3 steps (or 4 for schedule)
    assert.match(newScanFormSource, /function getSteps\(m:\s*ScanMode\):\s*string\[\]/);
    assert.match(newScanFormSource, /\['Target',\s*'Scan Profile',\s*'Review & Launch'\]/);

    // Step 2 Next advances straight to launchStepIdx
    assert.match(newScanFormSource, /if\s*\(isPresetStep\)\s*\{\s*setStep\(launchStepIdx\);\s*return;\s*\}/);

    // ToolsStep component is removed from the active wizard render
    assert.ok(
      !newScanFormSource.includes('<ToolsStep'),
      'NewScanForm must not render legacy standalone ToolsStep because Custom Profile is embedded in Step 2'
    );
  });

  await t.test('8. Floating Bottom Action Bar: Readiness pill & CTA disabled when 0 tools', () => {
    // Step 2 readiness calculation based on active tool count
    assert.match(newScanFormSource, /const selectedToolsCount\s*=\s*toolsState\.selectedTools\.length;/);
    assert.match(newScanFormSource, /if\s*\(selectedToolsCount === 0\)\s*return 'error';/);
    assert.match(newScanFormSource, /if\s*\(selectedToolsCount === 0\)\s*return 'Select at least 1 tool';/);

    // CTA disabled condition
    assert.match(newScanFormSource, /isPresetStep\s*&&\s*selectedToolsCount\s*===\s*0/);

    // Bottom action bar uses exact .ptk-target-scope-bar
    assert.match(newScanFormSource, /isPresetStep\s*\?\s*\(\s*<div className="ptk-target-scope ptk-target-scope-bar">/);
  });

  await t.test('9. ProfileMap: SVG Module Pipeline Map physics and orbit structure', () => {
    assert.match(profileMapSource, /export function ProfileMap/);
    assert.match(profileMapSource, /ProfileMapModule/);
    assert.match(profileMapSource, /requestAnimationFrame/);
    assert.match(profileMapSource, /isCustomized/);
  });

  await t.test('10. CSS Theme: Target scope CSS has all Custom Profile classes', () => {
    const requiredClasses = [
      '.cprof-wrap',
      '.cprof-toolbar',
      '.cprof-cats',
      '.cprof-cat-btn',
      '.cprof-actions',
      '.cprof-split',
      '.cprof-tools-col',
      '.cprof-tool-card',
      '.cprof-cfg-col',
      '.cprof-cfg-header',
      '.cprof-cfg-body',
    ];

    for (const cls of requiredClasses) {
      assert.ok(
        targetScopeCssSource.includes(cls),
        `target-scope.css must define class ${cls}`
      );
    }
  });

  await t.test('11. Backward Compatible Exports in PresetPicker', () => {
    assert.match(presetPickerSource, /export const PRIMARY_PROFILES = CORE_PROFILES;/);
    assert.match(presetPickerSource, /export function getPreset\(/);
    assert.match(presetPickerSource, /export function toolLabel\(/);
    assert.match(presetPickerSource, /export function AIPresetSuggestion\(/);
    assert.match(presetPickerSource, /export const PRESETS/);
  });

  await t.test('12. Premium Section Highlighting, Focus & Animation Effects', () => {
    // Section headers and eyebrows
    assert.match(presetPickerSource, /sec-header-row/);
    assert.match(presetPickerSource, /sec-eyebrow/);
    assert.match(presetPickerSource, /adv-section-card/);
    assert.match(presetPickerSource, /adv-icon-badge/);
    assert.match(presetPickerSource, /adv-tabs-segmented/);
    assert.match(presetPickerSource, /adv-tab-btn/);
    assert.match(presetPickerSource, /adv-collapse-btn/);
    assert.match(presetPickerSource, /scard-ico/);

    // CSS contains hover animations and focus glow effects
    assert.match(targetScopeCssSource, /\.adv-section-card/);
    assert.match(targetScopeCssSource, /\.adv-icon-badge/);
    assert.match(targetScopeCssSource, /\.adv-tabs-segmented/);
    assert.match(targetScopeCssSource, /\.scard-ico/);
    assert.match(targetScopeCssSource, /\.pcard::before/);
    assert.match(targetScopeCssSource, /\.scard::before/);
  });

  await t.test('13. Advanced Configuration: Single-click tool selection, GlowToggle, & layout integrity', () => {
    const sharedIndexPath = path.join(SRC_DIR, 'components/new-scan/shared/index.tsx');
    const sharedIndexSource = fs.readFileSync(sharedIndexPath, 'utf8');

    // 1. Single click on tool card immediately toggles tool & focuses
    assert.match(
      presetPickerSource,
      /onClick=\{\(\)\s*=>\s*handleToggleTool\(tool\.id\)\}/,
      'Tool card click must immediately invoke handleToggleTool(tool.id) for single-click selection'
    );

    // 2. Options button opens configuration without deselecting
    assert.match(
      presetPickerSource,
      /onClick=\{\(e\)\s*=>\s*\{\s*e\.stopPropagation\(\);\s*setFocusedToolId\(tool\.id\);\s*\}\}/,
      'Options button must stop propagation and only focus tool without deselecting'
    );

    // 3. Pre-tuned badge shown for tools without configurable options
    assert.match(presetPickerSource, /Pre-tuned/);

    // 4. GlowToggle uses primary brand color when active and smooth transitions
    assert.match(sharedIndexSource, /var\(--brand,\s*#4f46e5\)/);
    assert.match(sharedIndexSource, /translateX\(16px\)/);
    assert.match(sharedIndexSource, /ptk-glow-toggle/);

    // 5. Overflow isolation eliminates double scrollbars
    assert.match(targetScopeCssSource, /\.adv-scroll\.custom-mode/);
    assert.match(presetPickerSource, /advSubTab === 'custom' && 'custom-mode'/);
  });

  await t.test('14. Profile Intelligence: Display all selected targets (Single & Multi-Target)', () => {
    // 1. PresetPicker receives targets prop from NewScanForm
    assert.match(newScanFormSource, /targets=\{targets\}/);
    assert.match(presetPickerSource, /targets\?: string;/);

    // 2. Extracts all selected targets
    assert.match(presetPickerSource, /selectedTargetsList/);
    assert.match(presetPickerSource, /targets\s*\.split\(/);

    // 3. Single target keeps clean single banner layout
    assert.match(presetPickerSource, /selectedTargetsList\.length === 1/);
    assert.match(presetPickerSource, /className="ascope"/);

    // 4. Multiple targets renders .ascope-multi with responsive chip layout
    assert.match(presetPickerSource, /className="ascope ascope-multi"/);
    assert.match(presetPickerSource, /ascope-header/);
    assert.match(presetPickerSource, /ascope-chips/);
    assert.match(presetPickerSource, /ascope-chip/);
    assert.match(targetScopeCssSource, /\.ascope\.ascope-multi/);
    assert.match(targetScopeCssSource, /\.ascope-chips/);
    assert.match(targetScopeCssSource, /\.ascope-chip/);

    // 5. Change Scope action is present and accessible
    assert.match(presetPickerSource, /Change Scope/);
  });

  await t.test('15. Advanced Configuration Container: Natural content sizing with no bottom blank space', () => {
    // 1. .adv-section-card has flex: 1 and min-height: 0 to fill height
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.adv-section-card\s*\{[^}]*flex:\s*1;/);
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.adv-section-card\s*\{[^}]*min-height:\s*0;/);

    // 2. .preset-step-cols provides 100% height attached to footer
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.cols\.preset-step-cols/);
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.cols\.preset-step-cols #L,\s*\.ptk-target-scope \.cols\.preset-step-cols #R\s*\{[^}]*height:\s*100%;/);
    assert.match(presetPickerSource, /preset-step-cols/);

    // 3. .sgrid retains 3-column layout on desktop and fills 4 rows evenly
    assert.match(targetScopeCssSource, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\);/);
    assert.match(targetScopeCssSource, /grid-(?:template|auto)-rows:\s*(?:repeat\(4,\s*)?minmax\((?:0|min-content),\s*1fr\)\)?;?/);

    // 4. Estimated duration and tool count preserved on every card
    assert.match(presetPickerSource, /sp\.timeEstimate/);
    assert.match(presetPickerSource, /sp\.moduleIds\.length/);
  });

  await t.test('16. Profile Intelligence Overflow & Custom Profile Fullscreen Layout', () => {
    // 1. Right panel Included Modules has isolated overflow-y scrolling for 8+ tools (Deep profile)
    assert.match(targetScopeCssSource, /\.ptk-target-scope #R \.sec-included \.mod-list\s*\{[^}]*overflow-y:\s*auto;/);
    assert.match(targetScopeCssSource, /\.ptk-target-scope #R \.sc\s*\{[^}]*flex:\s*none;/);

    // 2. Custom profile split view fills 100% height (fullscreen) without hardcoded height cutoffs
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.cprof-split\s*\{[^}]*height:\s*100%;/);
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.cprof-split\s*\{[^}]*flex:\s*1;/);
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.cprof-tools-col\s*\{[^}]*overflow-y:\s*auto;/);
  });

  await t.test('17. Single Continuous Border (No Double Borders or Outer Spread Rings in Step 2)', () => {
    const sharedIndexPath = path.join(SRC_DIR, 'components/new-scan/shared/index.tsx');
    const sharedIndexSource = fs.readFileSync(sharedIndexPath, 'utf8');

    // 1. .pcard.on and hover have no box-shadow spread ring
    assert.doesNotMatch(targetScopeCssSource, /\.ptk-target-scope \.pcard\.on\s*\{[^}]*0\s+0\s+0\s+[1-9]/);
    assert.doesNotMatch(targetScopeCssSource, /\.ptk-target-scope \.pcard:hover\s*\{[^}]*0\s+0\s+0\s+[1-9]/);

    // 2. .scard.on and hover have no box-shadow spread ring
    assert.doesNotMatch(targetScopeCssSource, /\.ptk-target-scope \.scard\.on\s*\{[^}]*0\s+0\s+0\s+[1-9]/);
    assert.doesNotMatch(targetScopeCssSource, /\.ptk-target-scope \.scard:hover\s*\{[^}]*0\s+0\s+0\s+[1-9]/);

    // 3. .cprof-tool-card.focused has no box-shadow spread ring
    assert.doesNotMatch(targetScopeCssSource, /\.ptk-target-scope \.cprof-tool-card\.focused\s*\{[^}]*0\s+0\s+0\s+[1-9]/);

    // 4. shared/index.tsx SelectFieldView has no box-shadow spread ring
    assert.doesNotMatch(sharedIndexSource, /boxShadow:\s*on\s*\?\s*['"]0\s+0\s+0\s+[1-9]/);

    // 5. ::before top gradient line on .pcard and .scard is disabled
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.pcard::before\s*\{[^}]*display:\s*none;/);
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.scard::before\s*\{[^}]*display:\s*none;/);
  });

  await t.test('18. Preset and Profile Card Hover Stability (Zero Flickering, Fixed Geometry, Independent Selected/Hover States)', () => {
    // 1. .scard:hover does NOT use transform: translateY or scale (prevents boundary flickering)
    assert.doesNotMatch(targetScopeCssSource, /\.ptk-target-scope \.scard:hover\s*\{[^}]*translateY/);
    assert.doesNotMatch(targetScopeCssSource, /\.ptk-target-scope \.scard:hover\s*\{[^}]*scale\(/);

    // 2. .pcard:hover does NOT use transform: translateY or scale
    assert.doesNotMatch(targetScopeCssSource, /\.ptk-target-scope \.pcard:hover\s*\{[^}]*translateY/);
    assert.doesNotMatch(targetScopeCssSource, /\.ptk-target-scope \.pcard:hover\s*\{[^}]*scale\(/);

    // 3. .cprof-tool-card:hover does NOT translateY
    assert.doesNotMatch(targetScopeCssSource, /\.ptk-target-scope \.cprof-tool-card:hover\s*\{[^}]*translateY/);

    // 4. Pointer-events are disabled on direct child elements to eliminate child element hover churning
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.scard\s*>\s*\*\s*\{[^}]*pointer-events:\s*none;/);
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.pcard\s*>\s*\*\s*\{[^}]*pointer-events:\s*none;/);

    // 5. Selected states (.scard.on and .pcard.on) maintain brand border independently even when hovered
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.scard\.on:hover\s*\{[^}]*border-color:\s*var\(--brand\);/);
    assert.match(targetScopeCssSource, /\.ptk-target-scope \.pcard\.on:hover\s*\{[^}]*border-color:\s*var\(--brand\);/);
  });
});
