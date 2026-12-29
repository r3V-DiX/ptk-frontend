// Path: src/tests/nav-config.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  SIDEBAR_NAV, PROFILE_MENU, getProfileMenu, flattenNavLinks, findNavLink, findNavEntry, getActiveHref, isNavGroup,
} from '../components/layout/nav-config.ts';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const labels = (entries) => entries.map((e) => e.label);

test('Sidebar navigation config', async (t) => {
  await t.test('sections and entries match the approved structure', () => {
    assert.deepEqual(SIDEBAR_NAV.map((s) => s.label), ['Overview', 'Assets & Operations', 'Security', 'Reporting']);
    const [overview, assets, security, reporting] = SIDEBAR_NAV;
    assert.deepEqual(labels(overview.entries), ['Dashboard', 'Organization']);
    assert.deepEqual(labels(assets.entries), ['Targets', 'Scans', 'AI Pentest', 'IoT & Firmware Lab']);
    assert.deepEqual(labels(security.entries), ['Findings', 'Intelligence']);
    assert.deepEqual(labels(reporting.entries), ['Reports']);
  });

  await t.test('Scans and Intelligence are the only collapsible parents, with exactly the approved children', () => {
    const groups = SIDEBAR_NAV.flatMap((s) => s.entries).filter(isNavGroup);
    assert.deepEqual(groups.map((g) => g.label), ['Scans', 'Intelligence']);
    assert.deepEqual(labels(groups[0].children), ['All Scans', 'Bulk Scans', 'Scheduled']);
    assert.deepEqual(groups[0].children.map((l) => l.href), ['/dashboard/scans', '/dashboard/bulk-scans', '/dashboard/scheduled-scans']);
    assert.deepEqual(labels(groups[1].children), ['Exploit Intelligence', 'Threat Graph']);
    assert.deepEqual(groups[1].children.map((l) => l.href), ['/dashboard/exploits', '/dashboard/graph']);
  });

  await t.test('parents toggle and have star; sub-options have star pinning disabled', () => {
    const group = read('../components/layout/Sidebar-group.tsx');
    assert.ok(group.includes('aria-expanded={open}') && group.includes('aria-controls={panelId}'));
    assert.ok(group.includes('toggleFavorite'));
    assert.ok(/allowPinning=\{false\}/.test(group));
    assert.ok(SIDEBAR_NAV.flatMap((s) => s.entries).filter(isNavGroup).every((g) => 'href' in g));
  });

  await t.test('findNavEntry returns full NavGroup for group landing hrefs and NavLink for individual items', () => {
    const scansGroup = findNavEntry('/dashboard/scans-overview');
    assert.ok(scansGroup && isNavGroup(scansGroup));
    assert.equal(scansGroup.label, 'Scans');
    assert.equal(scansGroup.children.length, 3);

    const intelGroup = findNavEntry('/dashboard/intelligence');
    assert.ok(intelGroup && isNavGroup(intelGroup));
    assert.equal(intelGroup.label, 'Intelligence');
    assert.equal(intelGroup.children.length, 2);

    const dashboardLink = findNavEntry('/dashboard');
    assert.ok(dashboardLink && !isNavGroup(dashboardLink));
    assert.equal(dashboardLink.label, 'Dashboard');
  });

  await t.test('favorites open the exact page: every child resolves to itself, landing routes resolve to group nav', () => {
    for (const child of ['/dashboard/scans', '/dashboard/bulk-scans', '/dashboard/exploits', '/dashboard/graph', '/dashboard/targets']) {
      assert.equal(findNavLink(child)?.href, child);
    }
    assert.equal(findNavLink('/dashboard/scans-overview')?.href, '/dashboard/scans-overview');
    assert.equal(findNavLink('/dashboard/intelligence')?.href, '/dashboard/intelligence');
    assert.equal(findNavLink('/dashboard/ai-pentest')?.label, 'AI Pentest');
    for (const [route, to] of [['scans-overview', '/dashboard/scans'], ['intelligence', '/dashboard/exploits']]) {
      assert.ok(read(`../app/dashboard/${route}/page.tsx`).includes(`redirect('${to}')`));
    }
  });

  await t.test('every link is a unique same-origin relative path', () => {
    const hrefs = flattenNavLinks().map((l) => l.href);
    assert.equal(new Set(hrefs).size, hrefs.length);
    for (const href of hrefs) assert.ok(/^\/[^/\\]/.test(href), href);
  });

  await t.test('the longest matching link owns the route; parents follow their children', () => {
    const links = flattenNavLinks();
    assert.equal(getActiveHref('/dashboard', links), '/dashboard');
    assert.equal(getActiveHref('/dashboard/targets/abc', links), '/dashboard/targets');
    assert.equal(getActiveHref('/dashboard/scans', links), '/dashboard/scans');
    assert.equal(getActiveHref('/dashboard/scans/new', links), '/dashboard/scans');
    assert.equal(getActiveHref('/dashboard/scans/scan_1', links), '/dashboard/scans');
    assert.equal(getActiveHref('/dashboard/bulk-scans', links), '/dashboard/bulk-scans');
    // bulk scan details live under /dashboard/scans/bulk but belong to Bulk Scans
    assert.equal(getActiveHref('/dashboard/scans/bulk/b1', links), '/dashboard/bulk-scans');
    // AI Pentest owns the module page and every run page under it
    assert.equal(getActiveHref('/dashboard/ai-pentest', links), '/dashboard/ai-pentest');
    assert.equal(getActiveHref('/dashboard/ai-pentest/6f1c2a9e-0b7d-4c1e-9a55-3d2f8e7b1a40', links), '/dashboard/ai-pentest');
    assert.equal(getActiveHref('/dashboard/ai-pentestx', links), null);
    assert.equal(getActiveHref('/dashboard/exploits', links), '/dashboard/exploits');
    assert.equal(getActiveHref('/dashboard/graph', links), '/dashboard/graph');
    assert.equal(getActiveHref('/dashboard/scheduled-scans', links), '/dashboard/scheduled-scans');
    assert.equal(getActiveHref('/dashboard/scheduled-scans/new', links), '/dashboard/scheduled-scans');
  });
});

test('Profile menu config', async (t) => {
  await t.test('items follow the approved order for a platform admin', () => {
    const items = getProfileMenu(true).map((e) => (e.kind === 'divider' ? '—' : e.label));
    assert.deepEqual(items, ['Profile', 'Settings', 'Plans & Billing', 'Admin Portal', '—', 'Create Organization', '—', 'Sign Out']);
  });

  await t.test('Admin Portal is removed (not just hidden) for everyone else', () => {
    const items = getProfileMenu(false);
    assert.ok(!items.some((e) => e.kind !== 'divider' && e.label === 'Admin Portal'));
    assert.ok(!JSON.stringify(items).includes('/admin'));
    assert.deepEqual(
      items.map((e) => (e.kind === 'divider' ? '—' : e.label)),
      ['Profile', 'Settings', 'Plans & Billing', '—', 'Create Organization', '—', 'Sign Out'],
    );
  });

  await t.test('the only admin-only entry is Admin Portal, and the menu uses the existing platform-admin flag', () => {
    const adminOnly = PROFILE_MENU.filter((e) => e.kind === 'link' && e.adminOnly);
    assert.deepEqual(adminOnly.map((e) => e.id), ['admin-portal']);
    const top = read('../components/layout/TopNavActions.tsx');
    assert.ok(top.includes('isPlatformAdmin={isPlatformAdmin}'));
  });

  await t.test('accessible menu-button pattern', () => {
    const src = read('../components/layout/ProfileMenu.tsx');
    for (const needle of ['aria-haspopup="menu"', 'aria-expanded={open}', 'role="menu"', 'role="menuitem"', "'Escape'", "'ArrowDown'", "'ArrowUp'", 'triggerRef.current?.focus()', "'mousedown'"]) {
      assert.ok(src.includes(needle), needle);
    }
    assert.ok(!src.includes('dangerouslySetInnerHTML'));
  });
});
