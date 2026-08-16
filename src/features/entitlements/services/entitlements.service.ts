/**
 * src/features/entitlements/services/entitlements.service.ts
 *
 * Authoritative API client for Pentoolkit V2 Organization Entitlements,
 * Subscription Policies, Quotas, and Tool Policies (FE-V2-ENTITLEMENTS-2).
 */

import { ptkClient, unwrap } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';
import type {
  EffectiveOrganizationPolicy,
  OrganizationEntitlements,
} from '@/types/entitlements.types';

export const entitlementsService = {
  /**
   * Fetch complete, unified server-authoritative organization policy including:
   * effective plan, feature entitlements, live quotas, and scanner tool policies.
   *
   * GET /api/v2/organizations/{org_id}/policy
   */
  async getEffectivePolicy(orgId: string): Promise<EffectiveOrganizationPolicy> {
    if (!orgId || !orgId.trim()) {
      throw new Error('Organization ID is required to fetch effective policy');
    }
    const url = API_ENDPOINTS.ENTITLEMENTS_V2.POLICY(orgId);
    const res = await ptkClient.get(url);
    return unwrap<EffectiveOrganizationPolicy>(res);
  },

  /**
   * Fetch authoritative organization feature entitlements map.
   *
   * GET /api/v2/organizations/{org_id}/entitlements
   */
  async getEntitlements(orgId: string): Promise<EffectiveOrganizationPolicy> {
    if (!orgId || !orgId.trim()) {
      throw new Error('Organization ID is required to fetch entitlements');
    }
    const url = API_ENDPOINTS.ENTITLEMENTS_V2.ENTITLEMENTS(orgId);
    const res = await ptkClient.get(url);
    return unwrap<EffectiveOrganizationPolicy>(res);
  },
};
