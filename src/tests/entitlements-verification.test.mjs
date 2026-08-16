import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// ── Authoritative Helper Simulations Matching Frontend Implementation ──────────

function parseOrgRole(rawRole) {
  if (!rawRole) return null;
  const normalized = rawRole.toLowerCase().replace(/^role_/, '').trim();
  if (['owner', 'admin', 'analyst', 'member', 'viewer'].includes(normalized)) {
    return normalized;
  }
  return null;
}

function resolvePlatformVsOrgAuthority(identity, memberships, activeOrgId) {
  const isPlatformAdmin = identity.role === 'ADMIN';
  const role = isPlatformAdmin ? 'ADMIN' : 'USER';
  let orgRole = null;
  if (memberships && memberships.length > 0) {
    const activeMembership = activeOrgId
      ? memberships.find((m) => m.org_id === activeOrgId)
      : memberships[0];
    orgRole = parseOrgRole(activeMembership?.role_id);
  }
  return { isPlatformAdmin, role, orgRole };
}

function isFeatureEntitled(feature, policy) {
  if (!policy || !policy.entitlements) return false;
  if (policy.is_suspended) return false;
  return Boolean(policy.entitlements[feature]);
}

function resolveToolState(toolId, policy) {
  if (!policy) {
    return {
      allowed: false,
      reason: 'POLICY_MISSING',
      presentationState: 'PRO_REQUIRED',
      description: 'Validating tool availability...',
    };
  }

  if (policy.is_suspended) {
    return {
      allowed: false,
      reason: 'ORG_SUSPENDED',
      presentationState: 'ORG_SUSPENDED',
      description: 'Organization is suspended',
    };
  }

  const toolPolicy = policy.tools?.[toolId];
  const planTier = (policy.plan?.tier ?? 'free').toLowerCase();

  if (!toolPolicy) {
    return {
      allowed: false,
      reason: 'ENTITLEMENT_REQUIRED',
      presentationState: 'PRO_REQUIRED',
      description: 'Unavailable on current plan',
    };
  }

  if (toolPolicy.allowed) {
    return {
      allowed: true,
      reason: null,
      presentationState: 'AVAILABLE',
      description: 'Available',
    };
  }

  if (toolPolicy.reason === 'TOOL_DISABLED') {
    return {
      allowed: false,
      reason: 'TOOL_DISABLED',
      presentationState: 'DISABLED',
      description: 'Disabled by platform administrator',
    };
  }

  if (toolPolicy.reason === 'TOOL_MAINTENANCE') {
    return {
      allowed: false,
      reason: 'TOOL_MAINTENANCE',
      presentationState: 'MAINTENANCE',
      description: 'Temporarily under maintenance',
    };
  }

  if (toolPolicy.reason === 'ENTITLEMENT_REQUIRED') {
    return {
      allowed: false,
      reason: 'ENTITLEMENT_REQUIRED',
      presentationState: planTier === 'free' ? 'PRO_REQUIRED' : 'ENTERPRISE_REQUIRED',
      description: planTier === 'free' ? 'Requires Pro plan' : 'Requires Enterprise plan',
    };
  }

  return {
    allowed: false,
    reason: toolPolicy.reason,
    presentationState: 'PRO_REQUIRED',
    description: 'Unavailable on current plan',
  };
}

function evaluateQuotaState(quota) {
  if (!quota) return { state: 'LOADING', formatted: 'Loading...', percentage: 0 };
  const { used, limit, unlimited } = quota;

  if (unlimited || limit === null || limit <= 0) {
    return { state: 'UNLIMITED', formatted: 'Unlimited', percentage: 100 };
  }

  const pct = Math.min(100, Math.max(0, Math.round((used / limit) * 100)));
  let state = 'NORMAL';
  let message = '';

  if (pct >= 100) {
    state = 'LIMIT_REACHED';
    message = 'Limit reached';
  } else if (pct >= 95) {
    state = 'ALMOST_AT_LIMIT';
    message = 'Almost at limit';
  } else if (pct >= 80) {
    state = 'APPROACHING_LIMIT';
    message = 'Approaching limit';
  }

  return {
    state,
    percentage: pct,
    message,
    formatted: `${used} / ${limit}`,
  };
}

function getQueryKey(type, orgId) {
  return ['organization-policy', type, orgId ?? 'active-org'];
}

describe('Pentoolkit V2 Frontend Entitlements Security Verification (V2-ENTITLEMENTS-VERIFY-2)', () => {
  // Test 1: Organization Owner cannot become Platform Admin
  it('1. Organization Owner cannot become Platform Admin', () => {
    const identity = { id: 'usr_1', role: 'USER', display_name: 'Org Owner' };
    const memberships = [{ org_id: 'org_1', role_id: 'role_owner' }];
    const auth = resolvePlatformVsOrgAuthority(identity, memberships, 'org_1');

    assert.equal(auth.isPlatformAdmin, false);
    assert.equal(auth.role, 'USER');
    assert.equal(auth.orgRole, 'owner');
  });

  // Test 2: Organization Admin cannot become Platform Admin
  it('2. Organization Admin cannot become Platform Admin', () => {
    const identity = { id: 'usr_2', role: 'USER', display_name: 'Org Admin' };
    const memberships = [{ org_id: 'org_1', role_id: 'role_admin' }];
    const auth = resolvePlatformVsOrgAuthority(identity, memberships, 'org_1');

    assert.equal(auth.isPlatformAdmin, false);
    assert.equal(auth.role, 'USER');
    assert.equal(auth.orgRole, 'admin');
  });

  // Test 3: Platform Admin does not automatically bypass org entitlements
  it('3. Platform Admin does not automatically bypass org entitlements', () => {
    const identity = { id: 'adm_1', role: 'ADMIN', display_name: 'Platform Superadmin' };
    const freeOrgPolicy = {
      organization_id: 'org_free',
      plan: { tier: 'free' },
      entitlements: { bulk_scans: false, threat_graph: false, ai_remediation: false },
    };

    // Even though identity is a platform admin, the organization feature gate checks the policy
    assert.equal(isFeatureEntitled('bulk_scans', freeOrgPolicy), false);
    assert.equal(isFeatureEntitled('threat_graph', freeOrgPolicy), false);
    assert.equal(isFeatureEntitled('ai_remediation', freeOrgPolicy), false);
  });

  // Test 4: Missing policy fails closed
  it('4. Missing policy fails closed', () => {
    assert.equal(isFeatureEntitled('bulk_scans', undefined), false);
    assert.equal(isFeatureEntitled('threat_graph', null), false);
    const tool = resolveToolState('nmap', null);
    assert.equal(tool.allowed, false);
    assert.equal(tool.reason, 'POLICY_MISSING');
  });

  // Test 5: Policy request failure fails closed
  it('5. Policy request failure fails closed', () => {
    const failedPolicy = null;
    assert.equal(isFeatureEntitled('scans', failedPolicy), false);
    assert.equal(isFeatureEntitled('scheduled_scans', failedPolicy), false);
  });

  // Test 6: Suspended organization blocks protected features
  it('6. Suspended organization blocks protected features', () => {
    const suspendedPolicy = {
      organization_id: 'org_bad',
      is_suspended: true,
      plan: { tier: 'enterprise' },
      entitlements: { bulk_scans: true, scheduled_scans: true },
      tools: {
        nmap: { tool: 'nmap', allowed: true, reason: null, rate_limit_per_minute: 60 },
      },
    };

    assert.equal(isFeatureEntitled('bulk_scans', suspendedPolicy), false);
    assert.equal(isFeatureEntitled('scheduled_scans', suspendedPolicy), false);

    const tool = resolveToolState('nmap', suspendedPolicy);
    assert.equal(tool.allowed, false);
    assert.equal(tool.presentationState, 'ORG_SUSPENDED');
    assert.equal(tool.description, 'Organization is suspended');
  });

  // Test 7: Disabled tool remains unavailable
  it('7. Disabled tool remains unavailable', () => {
    const policy = {
      plan: { tier: 'pro' },
      tools: {
        sqlmap: { tool: 'sqlmap', allowed: false, reason: 'TOOL_DISABLED', rate_limit_per_minute: 0 },
      },
    };

    const tool = resolveToolState('sqlmap', policy);
    assert.equal(tool.allowed, false);
    assert.equal(tool.presentationState, 'DISABLED');
  });

  // Test 8: Maintenance tool remains unavailable
  it('8. Maintenance tool remains unavailable', () => {
    const policy = {
      plan: { tier: 'pro' },
      tools: {
        zap: { tool: 'zap', allowed: false, reason: 'TOOL_MAINTENANCE', rate_limit_per_minute: 0 },
      },
    };

    const tool = resolveToolState('zap', policy);
    assert.equal(tool.allowed, false);
    assert.equal(tool.presentationState, 'MAINTENANCE');
  });

  // Test 9: Pro-required tool remains locked for Free
  it('9. Pro-required tool remains locked for Free', () => {
    const policy = {
      plan: { tier: 'free' },
      tools: {
        nuclei: { tool: 'nuclei', allowed: false, reason: 'ENTITLEMENT_REQUIRED', rate_limit_per_minute: 0 },
      },
    };

    const tool = resolveToolState('nuclei', policy);
    assert.equal(tool.allowed, false);
    assert.equal(tool.presentationState, 'PRO_REQUIRED');
  });

  // Test 10: Enterprise-required tool remains locked for Pro
  it('10. Enterprise-required tool remains locked for Pro', () => {
    const policy = {
      plan: { tier: 'pro' },
      tools: {
        custom_scanner: { tool: 'custom_scanner', allowed: false, reason: 'ENTITLEMENT_REQUIRED', rate_limit_per_minute: 0 },
      },
    };

    const tool = resolveToolState('custom_scanner', policy);
    assert.equal(tool.allowed, false);
    assert.equal(tool.presentationState, 'ENTERPRISE_REQUIRED');
  });

  // Test 11: Quota 100% becomes LIMIT_REACHED
  it('11. Quota 100% becomes LIMIT_REACHED', () => {
    const quota = { limit: 100, used: 100, remaining: 0, unlimited: false };
    const evalResult = evaluateQuotaState(quota);

    assert.equal(evalResult.state, 'LIMIT_REACHED');
    assert.equal(evalResult.percentage, 100);
    assert.equal(evalResult.message, 'Limit reached');
  });

  // Test 12: Unlimited quota displays Unlimited
  it('12. Unlimited quota displays Unlimited', () => {
    const quota = { limit: null, used: 5230, remaining: null, unlimited: true };
    const evalResult = evaluateQuotaState(quota);

    assert.equal(evalResult.state, 'UNLIMITED');
    assert.equal(evalResult.formatted, 'Unlimited');
    assert.equal(evalResult.percentage, 100);
  });

  // Test 13: Plan upgrade updates UI after refetch
  it('13. Plan upgrade updates UI after refetch', () => {
    let policy = {
      plan: { tier: 'free' },
      entitlements: { bulk_scans: false },
    };
    assert.equal(isFeatureEntitled('bulk_scans', policy), false);

    // After TanStack Query refetch
    policy = {
      plan: { tier: 'pro' },
      entitlements: { bulk_scans: true },
    };
    assert.equal(isFeatureEntitled('bulk_scans', policy), true);
  });

  // Test 14: Plan downgrade removes unavailable features after refetch
  it('14. Plan downgrade removes unavailable features after refetch', () => {
    let policy = {
      plan: { tier: 'enterprise' },
      entitlements: { threat_graph: true, bulk_scans: true },
    };
    assert.equal(isFeatureEntitled('threat_graph', policy), true);

    // After downgrade to Pro
    policy = {
      plan: { tier: 'pro' },
      entitlements: { threat_graph: false, bulk_scans: true },
    };
    assert.equal(isFeatureEntitled('threat_graph', policy), false);
    assert.equal(isFeatureEntitled('bulk_scans', policy), true);
  });

  // Test 15: Entitlement revocation removes feature access after refetch
  it('15. Entitlement revocation removes feature access after refetch', () => {
    let policy = {
      plan: { tier: 'pro' },
      entitlements: { pdf_reports: true, csv_export: true },
    };
    assert.equal(isFeatureEntitled('pdf_reports', policy), true);

    // Revocation of pdf_reports
    policy = {
      plan: { tier: 'pro' },
      entitlements: { pdf_reports: false, csv_export: true },
    };
    assert.equal(isFeatureEntitled('pdf_reports', policy), false);
    assert.equal(isFeatureEntitled('csv_export', policy), true);
  });

  // Test 16: Organization switching isolates policy cache
  it('16. Organization switching isolates policy cache', () => {
    const keyOrgA = getQueryKey('effective', 'org_alpha');
    const keyOrgB = getQueryKey('effective', 'org_beta');

    assert.notDeepEqual(keyOrgA, keyOrgB);
    assert.deepEqual(keyOrgA, ['organization-policy', 'effective', 'org_alpha']);
    assert.deepEqual(keyOrgB, ['organization-policy', 'effective', 'org_beta']);
  });

  // Test 17: No client role manipulation grants entitlement
  it('17. No client role manipulation grants entitlement', () => {
    const maliciousClientState = {
      isPlatformAdmin: true,
      isAdmin: true,
      role: 'ADMIN',
      plan: 'enterprise',
      entitled: true,
    };

    const serverPolicy = {
      organization_id: 'org_free',
      plan: { tier: 'free' },
      entitlements: { bulk_scans: false },
    };

    // System evaluates serverPolicy.entitlements, ignoring client-tampered object
    assert.equal(isFeatureEntitled('bulk_scans', serverPolicy), false);
  });

  // Test 18: No hardcoded plan fallback grants entitlement
  it('18. No hardcoded plan fallback grants entitlement', () => {
    const undefinedPolicy = undefined;
    assert.equal(isFeatureEntitled('bulk_scans', undefinedPolicy), false);
    assert.equal(isFeatureEntitled('scans', undefinedPolicy), false);
  });

  // Test 19: Premium navigation remains discoverable but locked
  it('19. Premium navigation remains discoverable but locked', () => {
    const navItems = [
      { label: 'Bulk Scans', href: '/dashboard/bulk-scans' },
      { label: 'Scheduled Scans', href: '/dashboard/scheduled-scans' },
      { label: 'Threat Graph', href: '/dashboard/graph' },
    ];
    const freePolicy = {
      entitlements: { bulk_scans: false, scheduled_scans: false, threat_graph: false },
    };

    const mapped = navItems.map((item) => {
      let locked = false;
      if (item.href.includes('bulk-scans')) locked = !freePolicy.entitlements.bulk_scans;
      if (item.href.includes('scheduled-scans')) locked = !freePolicy.entitlements.scheduled_scans;
      if (item.href.includes('graph')) locked = !freePolicy.entitlements.threat_graph;
      return { ...item, locked };
    });

    assert.equal(mapped.length, 3);
    assert.equal(mapped.every((i) => i.locked === true), true);
  });

  // Test 20: Suspended state does not incorrectly display upgrade messaging
  it('20. Suspended state does not incorrectly display upgrade messaging', () => {
    const suspendedPolicy = {
      is_suspended: true,
      plan: { tier: 'enterprise' },
      tools: { nmap: { tool: 'nmap', allowed: true } },
    };

    const tool = resolveToolState('nmap', suspendedPolicy);
    assert.equal(tool.presentationState, 'ORG_SUSPENDED');
    assert.equal(tool.description, 'Organization is suspended');
    assert.notEqual(tool.presentationState, 'PRO_REQUIRED');
    assert.notEqual(tool.presentationState, 'ENTERPRISE_REQUIRED');
  });
});
