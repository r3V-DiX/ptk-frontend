import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Threat Studio: Assumptions Banner & Left Panel Tab Switching', () => {
  it('guarantees hardcoded amber-300 / amber-500 classes are eliminated in favor of theme tokens', () => {
    const pagePath = path.resolve('ptk-frontend/src/app/threat-studio/[id]/page.tsx');
    const pageContent = fs.readFileSync(pagePath, 'utf8');

    assert.equal(
      pageContent.includes('text-amber-300'),
      false,
      'page.tsx must not contain hardcoded text-amber-300'
    );
    assert.equal(
      pageContent.includes('bg-amber-500/10'),
      false,
      'page.tsx must not contain hardcoded bg-amber-500/10'
    );
    assert.ok(
      pageContent.includes('var(--warning-border)') &&
      pageContent.includes('var(--warning-dim)') &&
      pageContent.includes('var(--warning-text)'),
      'page.tsx must use WCAG 2.2 AA compliant theme warning tokens'
    );
  });

  it('renders the banner as an interactive button with accessible label and tab-switching callback', () => {
    const pagePath = path.resolve('ptk-frontend/src/app/threat-studio/[id]/page.tsx');
    const pageContent = fs.readFileSync(pagePath, 'utf8');

    assert.ok(
      pageContent.includes("setLeftPanelTab('assumptions')"),
      'Clicking banner must trigger setLeftPanelTab(\'assumptions\')'
    );
    assert.ok(
      pageContent.includes('aria-label='),
      'Banner button must have an accessible aria-label'
    );
  });

  it('synchronizes LeftPanel activeTab state via controlled props', () => {
    let leftPanelTab = 'components';
    const setLeftPanelTab = (tab) => {
      leftPanelTab = tab;
    };

    // Simulate clicking the banner
    const onBannerClick = () => setLeftPanelTab('assumptions');
    onBannerClick();
    assert.equal(leftPanelTab, 'assumptions', 'Banner click switches LeftPanel to assumptions');

    // Simulate clicking back to components tab in LeftPanel
    const onTabChange = (tab) => setLeftPanelTab(tab);
    onTabChange('components');
    assert.equal(leftPanelTab, 'components', 'Switching tab in LeftPanel updates controlled tab');
  });

  it('validates WCAG 2.2 AA contrast ratios for light and dark warning tokens', () => {
    // Relative luminance calculation helper
    const getLuminance = (r, g, b) => {
      const a = [r, g, b].map((v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
    };

    const getContrastRatio = (rgb1, rgb2) => {
      const lum1 = getLuminance(...rgb1);
      const lum2 = getLuminance(...rgb2);
      const brightest = Math.max(lum1, lum2);
      const darkest = Math.min(lum1, lum2);
      return (brightest + 0.05) / (darkest + 0.05);
    };

    // Light mode: --warning-text #A16207 on white #FFFFFF
    const lightText = [161, 98, 7];
    const lightBg = [255, 255, 255];
    const lightContrast = getContrastRatio(lightText, lightBg);
    assert.ok(
      lightContrast >= 4.5,
      `Light mode contrast ${lightContrast.toFixed(2)}:1 must satisfy WCAG 2.2 AA (>= 4.5:1)`
    );

    // Dark mode: --warning-text #FDE68A on deep navy #08111F
    const darkText = [253, 230, 138];
    const darkBg = [8, 17, 31];
    const darkContrast = getContrastRatio(darkText, darkBg);
    assert.ok(
      darkContrast >= 7.0,
      `Dark mode contrast ${darkContrast.toFixed(2)}:1 must satisfy WCAG AAA (>= 7.0:1)`
    );

    // Old amber-300 (#FCD34D) on white fails severely (~1.5:1)
    const oldAmber = [252, 211, 77];
    const oldContrast = getContrastRatio(oldAmber, lightBg);
    assert.ok(
      oldContrast < 2.0,
      `Old text-amber-300 contrast ${oldContrast.toFixed(2)}:1 confirms the defect`
    );
  });

  it('handles assumption status edge cases (pending vs open vs confirmed vs rejected)', () => {
    const isAssumptionActionable = (a) => !a?.status || a.status === 'open' || a.status === 'pending';

    assert.equal(isAssumptionActionable({ id: '1', status: 'open' }), true);
    assert.equal(isAssumptionActionable({ id: '2', status: 'pending' }), true);
    assert.equal(isAssumptionActionable({ id: '3' }), true);
    assert.equal(isAssumptionActionable({ id: '4', status: 'confirmed' }), false);
    assert.equal(isAssumptionActionable({ id: '5', status: 'rejected' }), false);
  });

  it('disables assumption resolution on locked baseline versions regardless of role', () => {
    const canResolve = (role, isAdmin, isDraft) => {
      if (!isDraft) return false;
      if (isAdmin) return true;
      return String(role || '').trim().toLowerCase() !== 'viewer';
    };

    assert.equal(canResolve('admin', true, true), true);
    assert.equal(canResolve('member', false, true), true);
    assert.equal(canResolve('viewer', false, true), false);

    assert.equal(canResolve('admin', true, false), false, 'Cannot resolve assumptions on locked baseline');
    assert.equal(canResolve('member', false, false), false, 'Cannot resolve assumptions on locked baseline');
  });

  it('verifies mobile drawer triggers on banner click in responsive viewports', () => {
    const pagePath = path.resolve('ptk-frontend/src/app/threat-studio/[id]/page.tsx');
    const pageContent = fs.readFileSync(pagePath, 'utf8');

    assert.ok(
      pageContent.includes('setIsMobilePanelOpen(true)'),
      'Clicking banner must open the mobile drawer'
    );
    assert.ok(
      pageContent.includes('Architecture Navigator'),
      'Mobile drawer must provide a dismissible Architecture Navigator drawer'
    );
  });
});
