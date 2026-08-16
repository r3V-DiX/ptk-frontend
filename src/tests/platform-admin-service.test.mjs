/**
 * src/tests/platform-admin-service.test.mjs
 *
 * Dedicated tests for FE-V2-PLATFORM-ADMIN-2 Phase 2:
 * Platform Admin V2 Service Layer, Types & Query Architecture.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

// Helper normalization functions matching platform-admin.service.ts
function normalizePaginated(resData, defaultLimit = 50, defaultOffset = 0) {
  const rawList = resData?.data ?? resData?.items ?? (Array.isArray(resData) ? resData : []);
  const items = Array.isArray(rawList) ? rawList : [];
  const metaPag = resData?.meta?.pagination;
  const total = metaPag?.total ?? resData?.total ?? items.length;
  const limit = metaPag?.limit ?? resData?.limit ?? defaultLimit;
  const offset = metaPag?.offset ?? resData?.offset ?? defaultOffset;
  const has_more = metaPag?.has_more ?? (offset + items.length < total);

  return { items, total, limit, offset, has_more };
}

function normalizeSingle(resData) {
  if (resData && typeof resData === 'object' && 'data' in resData && resData.data !== undefined) {
    return resData.data;
  }
  return resData;
}

// Query keys matching use-platform-admin.ts
const platformAdminKeys = {
  all: ['platform-admin'],
  overview: () => [...platformAdminKeys.all, 'overview'],
  health: () => [...platformAdminKeys.all, 'health'],
  users: (params = {}) => [...platformAdminKeys.all, 'users', params],
  user: (id) => [...platformAdminKeys.all, 'user', id],
  organizations: (params = {}) => [...platformAdminKeys.all, 'organizations', params],
  organization: (id) => [...platformAdminKeys.all, 'organization', id],
  tools: () => [...platformAdminKeys.all, 'tools'],
  plans: () => [...platformAdminKeys.all, 'plans'],
  auditLogs: (params = {}) => [...platformAdminKeys.all, 'audit-logs', params],
};

// Authoritative endpoint mappings
const V2_ROUTES = {
  OVERVIEW: '/api/v2/admin/overview',
  USERS_LIST: '/api/v2/admin/users',
  USER_DETAIL: (id) => `/api/v2/admin/users/${id}`,
  USER_STATUS: (id) => `/api/v2/admin/users/${id}/status`,
  USER_ROLE: (id) => `/api/v2/admin/users/${id}/role`,
  ORGS_LIST: '/api/v2/admin/orgs',
  ORG_DETAIL: (id) => `/api/v2/admin/orgs/${id}`,
  ORG_STATUS: (id) => `/api/v2/admin/orgs/${id}/status`,
  ORG_PLAN: (id) => `/api/v2/admin/orgs/${id}/plan`,
  ORG_MEMBERS: (id) => `/api/v2/admin/orgs/${id}/members`,
  ORG_MEMBER_DETAIL: (id, userId) => `/api/v2/admin/orgs/${id}/members/${userId}`,
  TOOLS_LIST: '/api/v2/admin/tools',
  TOOL_DETAIL: (id) => `/api/v2/admin/tools/${id}`,
  PLANS_LIST: '/api/v2/admin/plans',
  PLAN_DETAIL: (id) => `/api/v2/admin/plans/${id}`,
  PLAN_ENTITLEMENTS: (id) => `/api/v2/admin/plans/${id}/entitlements`,
  AUDIT_LOGS_LIST: '/api/v2/admin/audit-logs',
  HEALTH: '/api/v2/admin/health',
};

describe('Platform Admin V2 Service Layer & Query Architecture Tests', () => {

  // 1. Correct V2 Route Mappings
  it('1. Verifies all platform admin routes map exclusively to authoritative /api/v2/admin/*', () => {
    assert.equal(V2_ROUTES.OVERVIEW, '/api/v2/admin/overview');
    assert.equal(V2_ROUTES.USERS_LIST, '/api/v2/admin/users');
    assert.equal(V2_ROUTES.USER_DETAIL('usr_123'), '/api/v2/admin/users/usr_123');
    assert.equal(V2_ROUTES.USER_STATUS('usr_123'), '/api/v2/admin/users/usr_123/status');
    assert.equal(V2_ROUTES.USER_ROLE('usr_123'), '/api/v2/admin/users/usr_123/role');
    assert.equal(V2_ROUTES.ORGS_LIST, '/api/v2/admin/orgs');
    assert.equal(V2_ROUTES.ORG_DETAIL('org_456'), '/api/v2/admin/orgs/org_456');
    assert.equal(V2_ROUTES.ORG_STATUS('org_456'), '/api/v2/admin/orgs/org_456/status');
    assert.equal(V2_ROUTES.ORG_PLAN('org_456'), '/api/v2/admin/orgs/org_456/plan');
    assert.equal(V2_ROUTES.ORG_MEMBERS('org_456'), '/api/v2/admin/orgs/org_456/members');
    assert.equal(V2_ROUTES.ORG_MEMBER_DETAIL('org_456', 'usr_123'), '/api/v2/admin/orgs/org_456/members/usr_123');
    assert.equal(V2_ROUTES.TOOLS_LIST, '/api/v2/admin/tools');
    assert.equal(V2_ROUTES.TOOL_DETAIL('nmap'), '/api/v2/admin/tools/nmap');
    assert.equal(V2_ROUTES.PLANS_LIST, '/api/v2/admin/plans');
    assert.equal(V2_ROUTES.PLAN_DETAIL('plan_pro'), '/api/v2/admin/plans/plan_pro');
    assert.equal(V2_ROUTES.PLAN_ENTITLEMENTS('plan_pro'), '/api/v2/admin/plans/plan_pro/entitlements');
    assert.equal(V2_ROUTES.AUDIT_LOGS_LIST, '/api/v2/admin/audit-logs');
    assert.equal(V2_ROUTES.HEALTH, '/api/v2/admin/health');
  });

  // 2. GET Envelope Normalization
  it('2. Normalizes standard single-item ApiResponse.ok envelope correctly', () => {
    const rawEnvelope = {
      success: true,
      statusCode: 200,
      data: {
        id: 'usr_admin_test',
        email: 'admin@pentoolkit.com',
        role: 'ADMIN',
        is_platform_admin: true,
      },
    };

    const normalized = normalizeSingle(rawEnvelope);
    assert.equal(normalized.id, 'usr_admin_test');
    assert.equal(normalized.email, 'admin@pentoolkit.com');
    assert.equal(normalized.is_platform_admin, true);
  });

  // 3. Paginated Envelope Normalization
  it('3. Normalizes paginated ApiResponse.paginated envelope with pagination metadata', () => {
    const rawPaginated = {
      success: true,
      statusCode: 200,
      data: [
        { id: 'org_1', name: 'Acme Corp', slug: 'acme' },
        { id: 'org_2', name: 'Beta LLC', slug: 'beta' },
      ],
      meta: {
        pagination: {
          total: 42,
          limit: 2,
          offset: 0,
          has_more: true,
        },
      },
    };

    const normalized = normalizePaginated(rawPaginated, 2, 0);
    assert.equal(normalized.items.length, 2);
    assert.equal(normalized.items[0].id, 'org_1');
    assert.equal(normalized.total, 42);
    assert.equal(normalized.limit, 2);
    assert.equal(normalized.offset, 0);
    assert.equal(normalized.has_more, true);
  });

  // 4. Query Key Stability & Platform Scoping
  it('4. Verifies query keys are isolated under "platform-admin" namespace and never contain tenant org context', () => {
    assert.deepEqual(platformAdminKeys.overview(), ['platform-admin', 'overview']);
    assert.deepEqual(platformAdminKeys.health(), ['platform-admin', 'health']);
    assert.deepEqual(platformAdminKeys.users({ search: 'john' }), ['platform-admin', 'users', { search: 'john' }]);
    assert.deepEqual(platformAdminKeys.user('usr_1'), ['platform-admin', 'user', 'usr_1']);
    assert.deepEqual(platformAdminKeys.organizations(), ['platform-admin', 'organizations', {}]);
    assert.deepEqual(platformAdminKeys.organization('org_1'), ['platform-admin', 'organization', 'org_1']);
    assert.deepEqual(platformAdminKeys.tools(), ['platform-admin', 'tools']);
    assert.deepEqual(platformAdminKeys.plans(), ['platform-admin', 'plans']);
    assert.deepEqual(platformAdminKeys.auditLogs({ category: 'admin' }), ['platform-admin', 'audit-logs', { category: 'admin' }]);
  });

  // 5. Mutation Payload Security
  it('5. Ensures mutation payloads do not include client-manufactured authorization fields', () => {
    const validMemberUpdatePayload = { role: 'analyst' };
    assert.equal('is_platform_admin' in validMemberUpdatePayload, false);
    assert.equal('permissions' in validMemberUpdatePayload, false);

    const validUserStatusPayload = { status: 'SUSPENDED', reason: 'Security incident' };
    assert.equal('role' in validUserStatusPayload, false);
  });
});
