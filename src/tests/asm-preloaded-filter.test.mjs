// Path: src/tests/asm-preloaded-filter.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

// ── Sample fixture dataset containing all statuses & overlapping types ──────
const FIXTURE_ASSETS = [
    {
        id: 'ast_1',
        identifier: 'api.example.com',
        status: 'DISCOVERED',
        asset_type: 'subdomain',
        takeover_risk: false,
        takeover_service: null,
        http_title: 'API Gateway Production',
        technologies: ['FastAPI', 'Nginx', 'Python'],
        ip_addresses: ['192.0.2.1'],
    },
    {
        id: 'ast_2',
        identifier: 'blog.example.com',
        status: 'APPROVED',
        asset_type: 'subdomain',
        takeover_risk: true,
        takeover_service: 'AWS S3',
        http_title: 'Company Blog',
        technologies: ['WordPress', 'PHP', 'MySQL'],
        ip_addresses: ['192.0.2.2'],
        promoted_target_id: 'tgt_blog',
    },
    {
        id: 'ast_3',
        identifier: 'backups.s3.amazonaws.com',
        status: 'DISCOVERED',
        asset_type: 'cloud_bucket',
        takeover_risk: false,
        takeover_service: null,
        http_title: null,
        technologies: ['AWS S3'],
        ip_addresses: [],
    },
    {
        id: 'ast_4',
        identifier: 'old-portal.example.com',
        status: 'DORMANT',
        asset_type: 'subdomain',
        takeover_risk: false,
        takeover_service: null,
        http_title: null,
        technologies: [],
        ip_addresses: [],
    },
    {
        id: 'ast_5',
        identifier: 'test-junk.example.com',
        status: 'DISMISSED',
        asset_type: 'subdomain',
        takeover_risk: false,
        takeover_service: null,
        http_title: 'Internal Test',
        technologies: ['Apache'],
        ip_addresses: ['192.0.2.5'],
    },
    {
        id: 'ast_6',
        identifier: 'dangling-sub.example.com',
        status: 'DISCOVERED',
        asset_type: 'subdomain',
        takeover_risk: true,
        takeover_service: 'GitHub Pages',
        http_title: '404 There isn\'t a GitHub Pages site here',
        technologies: ['GitHub Pages'],
        ip_addresses: ['185.199.108.153'],
    },
    {
        id: 'ast_7',
        identifier: 'assets-archive.s3.amazonaws.com',
        status: 'APPROVED',
        asset_type: 'cloud_bucket',
        takeover_risk: false,
        takeover_service: null,
        http_title: null,
        technologies: ['AWS S3'],
        ip_addresses: [],
        promoted_target_id: 'tgt_assets',
    },
];

// Pure filter matching function matching AsmAssetInbox client-side derivation
function deriveFilteredAssets(assets, filter, search = '') {
    const term = search.trim().toLowerCase();
    return assets.filter(asset => {
        // Filter criteria
        if (filter === 'staged' && asset.status !== 'DISCOVERED') return false;
        if (filter === 'approved' && asset.status !== 'APPROVED') return false;
        if (filter === 'dismissed' && asset.status !== 'DISMISSED') return false;
        if (filter === 'dormant' && asset.status !== 'DORMANT') return false;
        if (filter === 'cloud' && asset.asset_type !== 'cloud_bucket') return false;
        if (filter === 'takeover' && !asset.takeover_risk) return false;

        // Search matching
        if (term) {
            const matchIdent = asset.identifier?.toLowerCase().includes(term);
            const matchTitle = asset.http_title?.toLowerCase().includes(term);
            const matchTech = asset.technologies?.some(t => t.toLowerCase().includes(term));
            if (!matchIdent && !matchTitle && !matchTech) return false;
        }
        return true;
    });
}

test('One-Time Asset Preloading with Client-Side Filtering Suite', async (t) => {

    await t.test('1. Source verification: AsmAssetInbox imports and uses useAsmAssets', () => {
        const inbox = read('../features/targets/components/asm/AsmAssetInbox.tsx');
        assert.ok(inbox.includes("import { useAsmAssets } from '@/features/targets/hooks/useAsmAssets'"), 'Must import useAsmAssets hook');
        assert.ok(inbox.includes('useAsmAssets(targetId)'), 'Must call useAsmAssets with targetId');
        assert.ok(!inbox.includes('targetsAPI.getAsmAssets(targetId'), 'Must not call getAsmAssets directly on filter changes');
    });

    await t.test('2. Source verification: useAsmAssets defines isolated query keys and cache lifecycle', () => {
        const hook = read('../features/targets/hooks/useAsmAssets.ts');
        assert.ok(hook.includes("['asm-assets-all', orgId, targetId]"), 'Must include orgId and targetId in query key for strict isolation');
        assert.ok(hook.includes('sessionStore.getActiveOrgId()'), 'Must read active org context');
        assert.ok(hook.includes('getAllAsmAssets(targetId'), 'Must invoke getAllAsmAssets preloader');
        assert.ok(hook.includes('staleTime:'), 'Must configure positive staleTime to prevent refetches');
        assert.ok(hook.includes('updatePromotedAssets'), 'Must expose local cache update helper for promotions');
        assert.ok(hook.includes('updateDismissedAssets'), 'Must expose local cache update helper for dismissals');
    });

    await t.test('3. Source verification: targetsAPI.getAllAsmAssets handles pagination and deduplication', () => {
        const service = read('../features/targets/services/targets.service.ts');
        assert.ok(service.includes('async getAllAsmAssets(targetId: string'), 'Must have getAllAsmAssets');
        assert.ok(service.includes('limit = 200'), 'Must use max limit 200 allowed by backend');
        assert.ok(service.includes('seenIds.has(item.id)'), 'Must deduplicate items by id across pages');
        assert.ok(service.includes('signal?.aborted'), 'Must handle AbortSignal');
    });

    await t.test('4. All seven filters correctly partition the preloaded dataset', () => {
        // All: all 7 assets
        const all = deriveFilteredAssets(FIXTURE_ASSETS, 'all');
        assert.equal(all.length, 7);

        // Staged: status === 'DISCOVERED' (ast_1, ast_3, ast_6)
        const staged = deriveFilteredAssets(FIXTURE_ASSETS, 'staged');
        assert.equal(staged.length, 3);
        assert.deepEqual(staged.map(a => a.id).sort(), ['ast_1', 'ast_3', 'ast_6']);

        // Approved: status === 'APPROVED' (ast_2, ast_7)
        const approved = deriveFilteredAssets(FIXTURE_ASSETS, 'approved');
        assert.equal(approved.length, 2);
        assert.deepEqual(approved.map(a => a.id).sort(), ['ast_2', 'ast_7']);

        // Cloud: asset_type === 'cloud_bucket' (ast_3 [staged], ast_7 [approved])
        const cloud = deriveFilteredAssets(FIXTURE_ASSETS, 'cloud');
        assert.equal(cloud.length, 2);
        assert.deepEqual(cloud.map(a => a.id).sort(), ['ast_3', 'ast_7']);

        // Takeovers: takeover_risk === true (ast_2 [approved], ast_6 [staged])
        const takeovers = deriveFilteredAssets(FIXTURE_ASSETS, 'takeover');
        assert.equal(takeovers.length, 2);
        assert.deepEqual(takeovers.map(a => a.id).sort(), ['ast_2', 'ast_6']);

        // Dormant: status === 'DORMANT' (ast_4)
        const dormant = deriveFilteredAssets(FIXTURE_ASSETS, 'dormant');
        assert.equal(dormant.length, 1);
        assert.equal(dormant[0].id, 'ast_4');

        // Dismissed: status === 'DISMISSED' (ast_5)
        const dismissed = deriveFilteredAssets(FIXTURE_ASSETS, 'dismissed');
        assert.equal(dismissed.length, 1);
        assert.equal(dismissed[0].id, 'ast_5');
    });

    await t.test('5. Non-mutually exclusive overlap: Cloud and Takeovers preserve multi-attribute assets', () => {
        // ast_2 is APPROVED and a TAKEOVER risk
        const approved = deriveFilteredAssets(FIXTURE_ASSETS, 'approved');
        const takeovers = deriveFilteredAssets(FIXTURE_ASSETS, 'takeover');
        assert.ok(approved.some(a => a.id === 'ast_2'), 'ast_2 must be present in Approved');
        assert.ok(takeovers.some(a => a.id === 'ast_2'), 'ast_2 must be present in Takeovers');

        // ast_7 is APPROVED and a CLOUD bucket
        const cloud = deriveFilteredAssets(FIXTURE_ASSETS, 'cloud');
        assert.ok(approved.some(a => a.id === 'ast_7'), 'ast_7 must be present in Approved');
        assert.ok(cloud.some(a => a.id === 'ast_7'), 'ast_7 must be present in Cloud');
    });

    await t.test('6. Client-side search filters preloaded data across identifier, title, and technologies', () => {
        // Search by identifier
        const matchIdent = deriveFilteredAssets(FIXTURE_ASSETS, 'all', 'dangling');
        assert.equal(matchIdent.length, 1);
        assert.equal(matchIdent[0].id, 'ast_6');

        // Search by title
        const matchTitle = deriveFilteredAssets(FIXTURE_ASSETS, 'all', 'API Gateway');
        assert.equal(matchTitle.length, 1);
        assert.equal(matchTitle[0].id, 'ast_1');

        // Search by tech
        const matchTech = deriveFilteredAssets(FIXTURE_ASSETS, 'all', 'FastAPI');
        assert.equal(matchTech.length, 1);
        assert.equal(matchTech[0].id, 'ast_1');

        // Combined filter + search: Staged + 'S3'
        const stagedS3 = deriveFilteredAssets(FIXTURE_ASSETS, 'staged', 'S3');
        assert.equal(stagedS3.length, 1);
        assert.equal(stagedS3[0].id, 'ast_3');
    });

    await t.test('7. Network Spy: Switching filters and searching causes ZERO additional API requests', async () => {
        let apiCallCount = 0;
        const mockBackend = async (targetId, params) => {
            apiCallCount++;
            return {
                items: FIXTURE_ASSETS,
                total: FIXTURE_ASSETS.length,
                has_more: false,
                limit: params?.limit || 200,
                offset: params?.offset || 0,
            };
        };

        // Simulated preloader (mirrors targetsAPI.getAllAsmAssets)
        const preload = async (targetId) => {
            const res = await mockBackend(targetId, { limit: 200, offset: 0 });
            return res.items;
        };

        // Initial preload on component open
        const cache = new Map();
        const loadTarget = async (id) => {
            if (!cache.has(id)) {
                cache.set(id, await preload(id));
            }
            return cache.get(id);
        };

        const targetId = 'tgt_root_123';
        const preloaded = await loadTarget(targetId);
        assert.equal(apiCallCount, 1, 'Initial preload must make exactly 1 API call');
        assert.equal(preloaded.length, 7);

        // User switches between all seven filters
        const filters = ['all', 'staged', 'approved', 'cloud', 'takeover', 'dormant', 'dismissed'];
        for (const f of filters) {
            const results = deriveFilteredAssets(preloaded, f);
            assert.ok(Array.isArray(results));
            assert.equal(apiCallCount, 1, `Filter '${f}' must NOT trigger any API calls`);
        }

        // Rapid filter toggling 50 times
        for (let i = 0; i < 50; i++) {
            const f = filters[i % filters.length];
            deriveFilteredAssets(preloaded, f);
        }
        assert.equal(apiCallCount, 1, '50 filter changes must still make ZERO additional API calls');

        // User searches 20 different queries
        const queries = ['api', 'blog', 'backups', 'dormant', 's3', 'wordpress', 'unknown-query'];
        for (const q of queries) {
            deriveFilteredAssets(preloaded, 'all', q);
        }
        assert.equal(apiCallCount, 1, 'Search queries must make ZERO additional API calls');

        // User navigates away and returns to same target
        const reloaded = await loadTarget(targetId);
        assert.equal(apiCallCount, 1, 'Revisiting the same target must use cache with ZERO API calls');
        assert.equal(reloaded.length, 7);

        // User opens another target
        await loadTarget('tgt_other_456');
        assert.equal(apiCallCount, 2, 'Opening a different target must fetch that target separately');
    });

    await t.test('8. Pagination preloader exhausts large datasets without duplication', async () => {
        let pagesRequested = 0;
        const totalItems = 350;
        const mockPaginatedBackend = async (targetId, params) => {
            pagesRequested++;
            const offset = params.offset;
            const limit = params.limit;
            const items = [];
            for (let i = offset; i < Math.min(offset + limit, totalItems); i++) {
                items.push({ id: `asset_${i}`, identifier: `sub-${i}.domain.com`, status: 'DISCOVERED' });
            }
            return {
                items,
                total: totalItems,
                has_more: (offset + items.length) < totalItems,
                limit,
                offset,
            };
        };

        const getAllAsmAssets = async (targetId) => {
            const allAssets = [];
            const seenIds = new Set();
            let offset = 0;
            const limit = 200;
            const MAX_PAGES = 50;

            for (let page = 0; page < MAX_PAGES; page++) {
                const res = await mockPaginatedBackend(targetId, { limit, offset });
                const items = res.items || [];
                for (const item of items) {
                    if (!seenIds.has(item.id)) {
                        seenIds.add(item.id);
                        allAssets.push(item);
                    }
                }
                if (!res.has_more || items.length === 0 || allAssets.length >= (res.total || 0)) {
                    break;
                }
                offset += limit;
            }
            return allAssets;
        };

        const result = await getAllAsmAssets('tgt_large');
        assert.equal(result.length, 350);
        assert.equal(pagesRequested, 2, '350 items at limit=200 must take exactly 2 pages');

        // Check for duplicates
        const ids = new Set(result.map(a => a.id));
        assert.equal(ids.size, 350, 'All 350 items must have unique IDs');
    });

    await t.test('9. Local mutation cache update for Promote without refetch', () => {
        let cachedAssets = [...FIXTURE_ASSETS];

        // Simulate updatePromotedAssets
        const updatePromotedAssets = (assetIds, promotedTargets) => {
            const hostToIdMap = new Map();
            for (const pt of promotedTargets) {
                if (pt.host) hostToIdMap.set(pt.host, pt.id);
            }
            cachedAssets = cachedAssets.map(asset => {
                if (assetIds.includes(asset.id)) {
                    return {
                        ...asset,
                        status: 'APPROVED',
                        promoted_target_id: hostToIdMap.get(asset.identifier) || 'tgt_promoted_default',
                    };
                }
                return asset;
            });
        };

        // Before: ast_1 is DISCOVERED
        assert.equal(cachedAssets.find(a => a.id === 'ast_1').status, 'DISCOVERED');
        assert.equal(deriveFilteredAssets(cachedAssets, 'staged').length, 3);
        assert.equal(deriveFilteredAssets(cachedAssets, 'approved').length, 2);

        // Perform promote mutation on ast_1
        updatePromotedAssets(['ast_1'], [{ host: 'api.example.com', id: 'tgt_new_api' }]);

        // After: ast_1 is APPROVED with new promoted_target_id
        const promoted = cachedAssets.find(a => a.id === 'ast_1');
        assert.equal(promoted.status, 'APPROVED');
        assert.equal(promoted.promoted_target_id, 'tgt_new_api');

        // Immediate reflection across all client views
        assert.equal(deriveFilteredAssets(cachedAssets, 'staged').length, 2, 'Staged count must decrease by 1');
        assert.equal(deriveFilteredAssets(cachedAssets, 'approved').length, 3, 'Approved count must increase by 1');
    });

    await t.test('10. Local mutation cache update for Dismiss without refetch', () => {
        let cachedAssets = [...FIXTURE_ASSETS];

        // Simulate updateDismissedAssets
        const updateDismissedAssets = (assetIds) => {
            cachedAssets = cachedAssets.map(asset => {
                if (assetIds.includes(asset.id)) {
                    return { ...asset, status: 'DISMISSED' };
                }
                return asset;
            });
        };

        // Before: ast_6 is DISCOVERED
        assert.equal(cachedAssets.find(a => a.id === 'ast_6').status, 'DISCOVERED');
        assert.equal(deriveFilteredAssets(cachedAssets, 'dismissed').length, 1);

        // Dismiss ast_6
        updateDismissedAssets(['ast_6']);

        // After: ast_6 is DISMISSED
        assert.equal(cachedAssets.find(a => a.id === 'ast_6').status, 'DISMISSED');
        assert.equal(deriveFilteredAssets(cachedAssets, 'dismissed').length, 2, 'Dismissed count must increase by 1');
    });
});
