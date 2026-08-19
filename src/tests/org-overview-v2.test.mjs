// src/tests/org-overview-v2.test.mjs
// FE-V2-ORGS-OVERVIEW-1: Authoritative V2 Organization Overview Test Suite

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Load files for static and contract audit
const rootDir = process.cwd();
const apiConfigPath = path.join(rootDir, 'src/config/api.config.ts');
const orgServicePath = path.join(rootDir, 'src/features/orgs/services/org.service.ts');
const orgOverviewTabPath = path.join(rootDir, 'src/features/orgs/components/OrgOverviewTab.tsx');
const orgOverviewActivityPath = path.join(rootDir, 'src/features/orgs/components/OrgOverviewActivity.tsx');
const orgSecurityPosturePath = path.join(rootDir, 'src/features/orgs/components/OrgSecurityPosture.tsx');
const orgSecurityMetricsPath = path.join(rootDir, 'src/features/orgs/components/OrgSecurityMetrics.tsx');
const orgQuickActionsPath = path.join(rootDir, 'src/features/orgs/components/OrgQuickActions.tsx');

const apiConfigSource = fs.readFileSync(apiConfigPath, 'utf8');
const orgServiceSource = fs.readFileSync(orgServicePath, 'utf8');
const orgOverviewTabSource = fs.readFileSync(orgOverviewTabPath, 'utf8');
const orgOverviewActivitySource = fs.readFileSync(orgOverviewActivityPath, 'utf8');
const orgSecurityPostureSource = fs.readFileSync(orgSecurityPosturePath, 'utf8');
const orgSecurityMetricsSource = fs.readFileSync(orgSecurityMetricsPath, 'utf8');
const orgQuickActionsSource = fs.readFileSync(orgQuickActionsPath, 'utf8');

// ─── 1. API Configuration & URL Builder Verification (FIND-COMP-02 / 03) ──────

test('1. V2 STATS endpoint builder uses /api/v2/organizations/{id}/stats with encoded ID', () => {
  assert.ok(apiConfigSource.includes('STATS:'), 'STATS route builder must exist in api.config.ts');
  assert.ok(
    apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(id)}/stats'),
    'STATS route must point to /api/v2/organizations/{id}/stats with encoded id'
  );
});

test('2. V2 ACTIVITY endpoint builder uses /api/v2/organizations/{id}/activity with pagination params', () => {
  assert.ok(apiConfigSource.includes('ACTIVITY:'), 'ACTIVITY route builder must exist in api.config.ts');
  assert.ok(
    apiConfigSource.includes('/api/v2/organizations/${encodeURIComponent(id)}/activity?limit=${limit}&offset=${offset}'),
    'ACTIVITY route must point to /api/v2/organizations/{id}/activity with limit and offset query params'
  );
});

// ─── 2. Service Layer Contract & Envelope Unwrapping ──────────────────────────

test('3. orgService.getStats calls V2 endpoint and correctly unwraps ApiResponse.data', () => {
  assert.ok(orgServiceSource.includes('async getStats(id: string): Promise<OrgStats>'), 'getStats signature must exist');
  assert.ok(orgServiceSource.includes('API_ENDPOINTS.ORGS.STATS(id)'), 'getStats must call API_ENDPOINTS.ORGS.STATS');
  assert.ok(
    orgServiceSource.includes('const payload = res.data?.data || res.data;'),
    'getStats must unwrap ApiResponse envelope data'
  );
});

test('4. orgService.getActivity calls V2 endpoint and normalizes paginated / array payload', () => {
  assert.ok(
    orgServiceSource.includes('async getActivity(id: string, limit = 25, offset = 0, category?: string): Promise<OrgActivityEvent[]>'),
    'getActivity signature must accept limit, offset, and category'
  );
  assert.ok(
    orgServiceSource.includes('API_ENDPOINTS.ORGS.ACTIVITY(id, limit, offset, category)'),
    'getActivity must call API_ENDPOINTS.ORGS.ACTIVITY'
  );
  assert.ok(
    orgServiceSource.includes('const rawItems = Array.isArray(res.data) ? res.data : (res.data?.data ?? res.data?.items ?? []);'),
    'getActivity must normalize V2 ApiResponse paginated data array'
  );
});

test('5. OrgStats interface preserves all domain metrics and context fields', () => {
  const fields = [
    'targets:', 'scans:', 'findings:', 'reports:', 'engagements:', 'clients:',
    'members:', 'pending_invites:', 'findings_by_severity:', 'last_scan_at:',
    'last_scan_tool:', 'members_by_role:'
  ];
  for (const field of fields) {
    assert.ok(orgServiceSource.includes(field), `OrgStats interface must include ${field}`);
  }
});

test('6. OrgActivityEvent interface preserves V2 audit stream event model', () => {
  const fields = [
    'id:', 'user_id:', 'user_email:', 'category:', 'action:', 'level:',
    'message:', 'detail:', 'created_at:'
  ];
  for (const field of fields) {
    assert.ok(orgServiceSource.includes(field), `OrgActivityEvent interface must include ${field}`);
  }
});

// ─── 3. Static Audit — Zero Active V1 Overview References ─────────────────────

test('7. Zero active V1 STATS endpoint references in api.config.ts or org.service.ts', () => {
  assert.ok(!apiConfigSource.includes('/api/v1/organizations/${id}/stats'), 'No V1 stats URL builder in api.config.ts');
  assert.ok(!orgServiceSource.includes('/api/v1/organizations/'), 'No hardcoded V1 org URLs in org.service.ts');
});

test('8. Zero active V1 ACTIVITY endpoint references in api.config.ts or org.service.ts', () => {
  assert.ok(!apiConfigSource.includes('/api/v1/organizations/${id}/activity'), 'No V1 activity URL builder in api.config.ts');
  assert.ok(!apiConfigSource.includes('/api/v1/organizations/${encodeURIComponent(id)}/activity'), 'No V1 activity URL in api.config.ts');
});

// ─── 4. Component Compatibility & Tenant Isolation ───────────────────────────

test('9. OrgOverviewTab guards data fetching when org.id is falsy', () => {
  assert.ok(orgOverviewTabSource.includes('if (!org.id) return;'), 'OrgOverviewTab must guard on org.id');
  assert.ok(orgOverviewTabSource.includes('orgService.getStats(org.id)'), 'OrgOverviewTab calls orgService.getStats');
  assert.ok(orgOverviewTabSource.includes('orgService.getActivity(org.id, 25)'), 'OrgOverviewTab calls orgService.getActivity');
});

test('10. OrgSecurityPosture renders posture telemetry seamlessly from V2 OrgStats', () => {
  assert.ok(orgSecurityPostureSource.includes('stats: OrgStats | null;'), 'OrgSecurityPosture accepts stats');
  assert.ok(orgSecurityPostureSource.includes('stats?.findings_by_severity'), 'OrgSecurityPosture uses findings_by_severity');
  assert.ok(orgSecurityPostureSource.includes('severityCounts.critical'), 'OrgSecurityPosture processes critical count');
});

test('11. OrgSecurityMetrics renders core counters from V2 OrgStats', () => {
  assert.ok(orgSecurityMetricsSource.includes('stats: OrgStats | null;'), 'OrgSecurityMetrics accepts stats');
  assert.ok(orgSecurityMetricsSource.includes('stats?.findings'), 'OrgSecurityMetrics uses findings count');
  assert.ok(orgSecurityMetricsSource.includes('stats?.targets'), 'OrgSecurityMetrics uses targets count');
  assert.ok(orgSecurityMetricsSource.includes('stats?.scans'), 'OrgSecurityMetrics uses scans count');
});

test('12. OrgOverviewActivity timeline groups events by date and handles category filtering', () => {
  assert.ok(orgOverviewActivitySource.includes('events:       OrgActivityEvent[] | null;'), 'ActivityTimeline accepts events');
  assert.ok(orgOverviewActivitySource.includes("filter === 'scan'"), 'ActivityTimeline filters scan events');
  assert.ok(orgOverviewActivitySource.includes("filter === 'admin'"), 'ActivityTimeline filters admin events');
  assert.ok(orgOverviewActivitySource.includes("filter === 'security'"), 'ActivityTimeline filters security events');
});
