// Path: src/tests/asm-edge-cases.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('Continuous ASM Frontend modular architecture and edge-case protections', async (t) => {
    await t.test('AttackSurfaceTab is decomposed into dedicated sub-components', () => {
        const files = [
            '../features/targets/components/asm/AsmOverviewBanner.tsx',
            '../features/targets/components/asm/AsmTakeoverAlert.tsx',
            '../features/targets/components/asm/AsmPortsSection.tsx',
            '../features/targets/components/asm/AsmAssetInbox.tsx',
            '../features/targets/components/asm/AsmTechnologiesSection.tsx',
        ];
        for (const file of files) {
            assert.ok(existsSync(new URL(file, import.meta.url)), `Missing sub-component: ${file}`);
        }
    });

    await t.test('AttackSurfaceTab is lean and under 200 lines of code', () => {
        const src = read('../features/targets/components/AttackSurfaceTab.tsx');
        const lines = src.split('\n').length;
        assert.ok(lines < 200, `AttackSurfaceTab is too large: ${lines} lines (expected < 200)`);
        assert.ok(src.includes('AsmOverviewBanner'));
        assert.ok(src.includes('AsmTakeoverAlert'));
        assert.ok(src.includes('AsmAssetInbox'));
        assert.ok(src.includes('AsmPortsSection'));
        assert.ok(src.includes('AsmTechnologiesSection'));
    });

    await t.test('Edge Case 1: Search keystroke debouncing (300ms) and out-of-order request guard', () => {
        const inbox = read('../features/targets/components/asm/AsmAssetInbox.tsx');
        assert.ok(inbox.includes('setTimeout'), 'Must debounce search input');
        assert.ok(inbox.includes('300'), 'Must debounce by 300ms');
        assert.ok(inbox.includes('requestIdRef'), 'Must track request sequence ID to prevent race conditions');
        assert.ok(inbox.includes('currentReq === requestIdRef.current'), 'Must verify request is current');
    });

    await t.test('Edge Case 2: Selection state reset on filter or search changes', () => {
        const inbox = read('../features/targets/components/asm/AsmAssetInbox.tsx');
        assert.ok(inbox.includes('setSelectedIds(new Set())'), 'Must reset selection set');
        // Reset when filter changes
        assert.ok(inbox.includes('handleFilterSelect'), 'Must have handleFilterSelect');
        // Reset when search debounces
        assert.ok(inbox.includes('setDebouncedSearch'), 'Must update debounced search');
    });

    await t.test('Edge Case 3: Pagination support for large asset volumes', () => {
        const inbox = read('../features/targets/components/asm/AsmAssetInbox.tsx');
        assert.ok(inbox.includes('handleLoadMore'), 'Must support pagination handleLoadMore');
        assert.ok(inbox.includes('hasMore'), 'Must track hasMore pagination flag');
        assert.ok(inbox.includes('Load More Assets'), 'Must have Load More button in UI');
    });

    await t.test('Edge Case 4: Non-resolving and dormant assets filter tab', () => {
        const inbox = read('../features/targets/components/asm/AsmAssetInbox.tsx');
        assert.ok(inbox.includes("'dormant'"), 'Must support dormant filter tab');
        assert.ok(inbox.includes("params.status = 'DORMANT'"), 'Must query backend for DORMANT assets');
    });

    await t.test('Edge Case 5: Group targets guidance handling', () => {
        const banner = read('../features/targets/components/asm/AsmOverviewBanner.tsx');
        assert.ok(banner.includes('isGroup'), 'Banner must accept isGroup prop');
        assert.ok(banner.includes('Managed per root domain target'), 'Banner must display group guidance');
    });

    await t.test('Edge Case 6: Quota limit exceeded friendly error handling on bulk promotion', () => {
        const inbox = read('../features/targets/components/asm/AsmAssetInbox.tsx');
        assert.ok(inbox.includes('quota'), 'Must inspect error message for quota limits');
        assert.ok(inbox.includes('Quota Limit Reached'), 'Must show friendly target limit message');
    });

    await t.test('Edge Case 7: Strict text sanitization against XSS/HTML injection', () => {
        const inbox = read('../features/targets/components/asm/AsmAssetInbox.tsx');
        assert.ok(inbox.includes('safeText(asset.identifier'), 'Must sanitize asset identifier');
        assert.ok(inbox.includes('safeText(asset.http_title'), 'Must sanitize page title');
        assert.ok(inbox.includes('safeText(asset.takeover_service'), 'Must sanitize takeover service');
        assert.ok(!/dangerouslySetInnerHTML|\.innerHTML\s*=/.test(inbox), 'Must not use unsafe innerHTML');
    });
});
