/**
 * src/types/entitlements.types.ts
 *
 * Authoritative frontend models for Pentoolkit V2 Entitlements, Quotas,
 * Subscription Plans, and Tool Policies (FE-V2-ENTITLEMENTS-2).
 *
 * Target Backend Endpoints:
 *   - GET /api/v2/organizations/{org_id}/policy
 *   - GET /api/v2/organizations/{org_id}/entitlements
 */

import type { ToolDefinition } from '@/lib/config/tools';

export type PlanTier = 'free' | 'pro' | 'enterprise';

export interface EffectivePlan {
  id: string;
  name: string;
  tier: PlanTier | string;
  audience?: string | null;
  seat_limit: number | null;
  is_default: boolean;
  description?: string | null;
  price_monthly?: number | null;
  max_scans_per_day?: number | null;
  features?: Record<string, unknown>;
}

export interface QuotaItem {
  limit: number | null;
  used: number;
  remaining: number | null;
  unlimited: boolean;
  reset_at?: string | null;
}

export type ToolPolicyReasonCode =
  | 'ENTITLEMENT_REQUIRED'
  | 'TOOL_DISABLED'
  | 'TOOL_MAINTENANCE'
  | 'ORG_SUSPENDED'
  | null;

export interface EffectiveToolPolicy {
  tool: string;
  allowed: boolean;
  reason: ToolPolicyReasonCode;
  rate_limit_per_minute: number;
}

export type EntitlementFeatureCode =
  | 'scans'
  | 'bulk_scans'
  | 'scheduled_scans'
  | 'ai_insights'
  | 'ai_remediation'
  | 'threat_graph'
  | 'pqc'
  | 'clients'
  | 'engagements'
  | 'pdf_reports'
  | 'csv_export'
  | 'api_access'
  | 'custom_templates'
  | string;

export type OrganizationEntitlements = Record<EntitlementFeatureCode, boolean>;

export interface OrganizationQuotas {
  scans_per_month?: QuotaItem;
  scans_per_day?: QuotaItem;
  targets?: QuotaItem;
  members?: QuotaItem;
  [key: string]: QuotaItem | undefined;
}

export interface EffectiveOrganizationPolicy {
  scope?: 'organization' | 'personal';
  organization_id: string;
  organization_name: string;
  plan: EffectivePlan;
  entitlements: OrganizationEntitlements;
  quotas: OrganizationQuotas;
  tools: Record<string, EffectiveToolPolicy>;
  is_suspended?: boolean;
}

export type ToolPresentationState =
  | 'AVAILABLE'
  | 'PRO_REQUIRED'
  | 'ENTERPRISE_REQUIRED'
  | 'MAINTENANCE'
  | 'DISABLED'
  | 'ORG_SUSPENDED';

export interface EnrichedToolDefinition extends ToolDefinition {
  allowed: boolean;
  reason: ToolPolicyReasonCode;
  presentationState: ToolPresentationState;
  stateDescription: string;
  rateLimitPerMinute: number;
}
