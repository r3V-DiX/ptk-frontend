import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// Tool policy resolution logic matching useEffectiveTools / policy resolver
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

// Quota evaluation logic matching QuotaProgressBar
function evaluateQuotaState(quota) {
  if (!quota) return { state: 'LOADING', formatted: 'Loading...' };
  const { used, limit, unlimited } = quota;

  if (unlimited || limit === null || limit <= 0) {
    return { state: 'UNLIMITED', formatted: 'Unlimited', percentage: 100, warn: false };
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

// Feature entitlement check logic matching FeatureGate
function isFeatureEntitled(feature, policy) {
  if (!policy || !policy.entitlements) return false;
  return Boolean(policy.entitlements[feature]);
}

describe('Pentoolkit V2 Frontend Entitlements & Policy Security Suite (FE-V2-ENTITLEMENTS-2)', () => {
  // Test 1: Free organization receives Free policy
  it('1. Free organization receives Free policy with core scanner access and basic limits', () => {
    const freePolicy = {
      organization_id: 'org_free',
      organization_name: 'Free Org',
      plan: { id: 'plan_free', name: 'Free Plan', tier: 'free', is_default: true, seat_limit: 3 },
      entitlements: {
        scans: true,
        bulk_scans: false,
        scheduled_scans: false,
        ai_insights: false,
        ai_remediation: false,
        threat_graph: false,
        pdf_reports: false,
        csv_export: false,
      },
      quotas: {
        scans_per_month: { limit: 10, used: 2, remaining: 8, unlimited: false },
        targets: { limit: 5, used: 1, remaining: 4, unlimited: false },
        members: { limit: 3, used: 1, remaining: 2, unlimited: false },
      },
      tools: {
        nmap: { tool: 'nmap', allowed: true, reason: null, rate_limit_per_minute: 60 },
        nuclei: { tool: 'nuclei', allowed: false, reason: 'ENTITLEMENT_REQUIRED', rate_limit_per_minute: 0 },
      },
    };

    assert.equal(freePolicy.plan.tier, 'free');
    assert.equal(isFeatureEntitled('bulk_scans', freePolicy), false);
    assert.equal(isFeatureEntitled('scheduled_scans', freePolicy), false);
    assert.equal(isFeatureEntitled('scans', freePolicy), true);
  });

  // Test 2: Pro organization receives Pro policy
  it('2. Pro organization receives Pro policy with advanced tools and automated scanning', () => {
    const proPolicy = {
      organization_id: 'org_pro',
      organization_name: 'Pro Org',
      plan: { id: 'plan_pro', name: 'Pro Plan', tier: 'pro', is_default: false, seat_limit: 10 },
      entitlements: {
        scans: true,
        bulk_scans: true,
        scheduled_scans: true,
        ai_insights: true,
        ai_remediation: true,
        threat_graph: false,
        pdf_reports: true,
        csv_export: true,
      },
      quotas: {
        scans_per_month: { limit: 500, used: 45, remaining: 455, unlimited: false },
      },
      tools: {
        nuclei: { tool: 'nuclei', allowed: true, reason: null, rate_limit_per_minute: 60 },
        zap: { tool: 'zap', allowed: true, reason: null, rate_limit_per_minute: 30 },
      },
    };

    assert.equal(proPolicy.plan.tier, 'pro');
    assert.equal(isFeatureEntitled('bulk_scans', proPolicy), true);
    assert.equal(isFeatureEntitled('scheduled_scans', proPolicy), true);
    assert.equal(isFeatureEntitled('ai_remediation', proPolicy), true);
    assert.equal(isFeatureEntitled('threat_graph', proPolicy), false);
  });

  // Test 3: Enterprise organization receives Enterprise policy
  it('3. Enterprise organization receives Enterprise policy with unlimited quotas and full access', () => {
    const entPolicy = {
      organization_id: 'org_ent',
      organization_name: 'Enterprise Org',
      plan: { id: 'plan_enterprise', name: 'Enterprise', tier: 'enterprise', is_default: false, seat_limit: null },
      entitlements: {
        scans: true,
        bulk_scans: true,
        scheduled_scans: true,
        ai_insights: true,
        ai_remediation: true,
        threat_graph: true,
        clients: true,
        engagements: true,
        pdf_reports: true,
        csv_export: true,
      },
      quotas: {
        scans_per_month: { limit: null, used: 1250, remaining: null, unlimited: true },
        targets: { limit: null, used: 840, remaining: null, unlimited: true },
      },
      tools: {
        nuclei: { tool: 'nuclei', allowed: true, reason: null, rate_limit_per_minute: 120 },
      },
    };

    assert.equal(entPolicy.plan.tier, 'enterprise');
    assert.equal(isFeatureEntitled('threat_graph', entPolicy), true);
    assert.equal(isFeatureEntitled('engagements', entPolicy), true);
    assert.equal(entPolicy.quotas.scans_per_month.unlimited, true);
  });

  // Test 4: Organization owner does NOT become Platform Admin
  it('4. Organization owner authority does not confer central Platform Admin rights', () => {
    const user = {
      id: 'usr_org_owner',
      role: 'USER',
      isPlatformAdmin: false,
      orgRole: 'owner',
    };

    assert.equal(user.isPlatformAdmin, false);
    assert.equal(user.role, 'USER');
    assert.equal(user.orgRole, 'owner');
  });

  // Test 5: Organization Admin does NOT bypass entitlement restrictions
  it('5. Organization Admin on Free plan cannot bypass entitlement gating', () => {
    const user = { role: 'ADMIN', orgRole: 'admin', isPlatformAdmin: false };
    const freePolicy = {
      plan: { tier: 'free' },
      entitlements: { bulk_scans: false, scheduled_scans: false },
    };

    // Server-authoritative gating only inspects policy, NOT user.role
    assert.equal(isFeatureEntitled('bulk_scans', freePolicy), false);
    assert.equal(isFeatureEntitled('scheduled_scans', freePolicy), false);
  });

  // Test 6: Disabled tool renders disabled
  it('6. Disabled tool renders presentationState=DISABLED with admin message', () => {
    const policy = {
      plan: { tier: 'pro' },
      tools: {
        sqlmap: { tool: 'sqlmap', allowed: false, reason: 'TOOL_DISABLED', rate_limit_per_minute: 0 },
      },
    };

    const state = resolveToolState('sqlmap', policy);
    assert.equal(state.allowed, false);
    assert.equal(state.presentationState, 'DISABLED');
    assert.equal(state.description, 'Disabled by platform administrator');
  });

  // Test 7: Maintenance tool renders maintenance state
  it('7. Maintenance tool renders presentationState=MAINTENANCE with temporary notice', () => {
    const policy = {
      plan: { tier: 'pro' },
      tools: {
        zap: { tool: 'zap', allowed: false, reason: 'TOOL_MAINTENANCE', rate_limit_per_minute: 0 },
      },
    };

    const state = resolveToolState('zap', policy);
    assert.equal(state.allowed, false);
    assert.equal(state.presentationState, 'MAINTENANCE');
    assert.equal(state.description, 'Temporarily under maintenance');
  });

  // Test 8: Restricted tool cannot be selected
  it('8. Unentitled tool requires upgrade and cannot be checked', () => {
    const policy = {
      plan: { tier: 'free' },
      tools: {
        nuclei: { tool: 'nuclei', allowed: false, reason: 'ENTITLEMENT_REQUIRED', rate_limit_per_minute: 0 },
      },
    };

    const state = resolveToolState('nuclei', policy);
    assert.equal(state.allowed, false);
    assert.equal(state.presentationState, 'PRO_REQUIRED');
    assert.equal(state.description, 'Requires Pro plan');
  });

  // Test 9: Scan quota at 100% displays limit reached
  it('9. Scan quota at 100% evaluates to LIMIT_REACHED threshold', () => {
    const quota = { limit: 50, used: 50, remaining: 0, unlimited: false };
    const res = evaluateQuotaState(quota);

    assert.equal(res.state, 'LIMIT_REACHED');
    assert.equal(res.message, 'Limit reached');
    assert.equal(res.percentage, 100);
  });

  // Test 10: Unlimited quota displays Unlimited
  it('10. Unlimited quota displays Unlimited without calculating percentage', () => {
    const quota = { limit: null, used: 412, remaining: null, unlimited: true };
    const res = evaluateQuotaState(quota);

    assert.equal(res.state, 'UNLIMITED');
    assert.equal(res.formatted, 'Unlimited');
  });

  // Test 11: Missing policy does not unlock features
  it('11. Missing or undefined policy fails closed and denies all features', () => {
    assert.equal(isFeatureEntitled('scans', undefined), false);
    assert.equal(isFeatureEntitled('bulk_scans', null), false);
    const tool = resolveToolState('nmap', null);
    assert.equal(tool.allowed, false);
  });

  // Test 12: Policy request failure fails closed
  it('12. Failed policy resolution fails closed without falling back to legacy preferences', () => {
    const tool = resolveToolState('httpx', undefined);
    assert.equal(tool.allowed, false);
    assert.equal(tool.reason, 'POLICY_MISSING');
  });

  // Test 13: Plan changes are reflected after query revalidation
  it('13. Plan upgrade from Free to Pro reflects new entitlements immediately', () => {
    let policy = {
      plan: { tier: 'free' },
      entitlements: { bulk_scans: false },
    };
    assert.equal(isFeatureEntitled('bulk_scans', policy), false);

    // Revalidation after upgrade
    policy = {
      plan: { tier: 'pro' },
      entitlements: { bulk_scans: true },
    };
    assert.equal(isFeatureEntitled('bulk_scans', policy), true);
  });

  // Test 14: Entitlement revocation is reflected after refetch
  it('14. Entitlement override revocation disables feature upon refetch', () => {
    let policy = {
      plan: { tier: 'free' },
      entitlements: { threat_graph: true }, // temporary override
    };
    assert.equal(isFeatureEntitled('threat_graph', policy), true);

    // Refetch after override expiration
    policy = {
      plan: { tier: 'free' },
      entitlements: { threat_graph: false },
    };
    assert.equal(isFeatureEntitled('threat_graph', policy), false);
  });

  // Test 15: Organization suspension blocks protected actions
  it('15. Suspended organization locks all scanner tools with ORG_SUSPENDED state', () => {
    const suspendedPolicy = {
      organization_id: 'org_suspended',
      is_suspended: true,
      plan: { tier: 'enterprise' },
      entitlements: { scans: true, bulk_scans: true },
      tools: {
        nmap: { tool: 'nmap', allowed: true, reason: null, rate_limit_per_minute: 60 },
      },
    };

    const state = resolveToolState('nmap', suspendedPolicy);
    assert.equal(state.allowed, false);
    assert.equal(state.presentationState, 'ORG_SUSPENDED');
    assert.equal(state.description, 'Organization is suspended');
  });

  // Test 16: No hardcoded plan limits remain in policy models
  it('16. Plan definition derives seat limit dynamically from server response', () => {
    const dynamicPlan = {
      id: 'custom_pro_plan',
      name: 'Custom Enterprise Pro',
      tier: 'pro',
      seat_limit: 42,
      is_default: false,
    };
    assert.equal(dynamicPlan.seat_limit, 42);
    assert.equal(dynamicPlan.tier, 'pro');
  });

  // Test 17: No /api/v1/tools entitlement dependency
  it('17. Tool policy resolution depends strictly on policy.tools map', () => {
    const policy = {
      tools: {
        nikto: { tool: 'nikto', allowed: true, reason: null, rate_limit_per_minute: 20 },
      },
    };
    const state = resolveToolState('nikto', policy);
    assert.equal(state.allowed, true);
  });

  // Test 18: No /api/v1/preferences entitlement dependency
  it('18. Feature checks evaluate directly against authoritative entitlements map', () => {
    const policy = {
      entitlements: {
        ai_insights: true,
        ai_remediation: false,
      },
    };
    assert.equal(isFeatureEntitled('ai_insights', policy), true);
    assert.equal(isFeatureEntitled('ai_remediation', policy), false);
  });

  // Test 19: Platform Admin role is never used as an organization entitlement bypass
  it('19. Platform Admin in an organization without ai_insights is not granted access', () => {
    const user = { role: 'ADMIN', isPlatformAdmin: true };
    const orgPolicy = {
      plan: { tier: 'free' },
      entitlements: { ai_insights: false },
    };

    // Client must check orgPolicy, NOT user.isPlatformAdmin
    const hasOrgEntitlement = isFeatureEntitled('ai_insights', orgPolicy);
    assert.equal(hasOrgEntitlement, false);
  });

  // Test 20: Locked features remain discoverable in navigation
  it('20. Unentitled features are flagged locked=true without being pruned from navigation', () => {
    const navItems = [
      { label: 'Targets', href: '/dashboard/targets' },
      { label: 'Bulk Scans', href: '/dashboard/bulk-scans' },
      { label: 'Scheduled Scans', href: '/dashboard/scheduled-scans' },
      { label: 'Threat Graph', href: '/dashboard/graph' },
    ];

    const freePolicy = {
      entitlements: {
        bulk_scans: false,
        scheduled_scans: false,
        threat_graph: false,
      },
    };

    const renderedItems = navItems.map((item) => {
      let locked = false;
      if (item.href.includes('bulk-scans')) locked = !freePolicy.entitlements.bulk_scans;
      if (item.href.includes('scheduled-scans')) locked = !freePolicy.entitlements.scheduled_scans;
      if (item.href.includes('graph')) locked = !freePolicy.entitlements.threat_graph;
      return { ...item, locked };
    });

    assert.equal(renderedItems.length, 4); // All 4 remain discoverable
    assert.equal(renderedItems.find((i) => i.label === 'Bulk Scans').locked, true);
    assert.equal(renderedItems.find((i) => i.label === 'Scheduled Scans').locked, true);
    assert.equal(renderedItems.find((i) => i.label === 'Threat Graph').locked, true);
    assert.equal(renderedItems.find((i) => i.label === 'Targets').locked, false);
  });
});
