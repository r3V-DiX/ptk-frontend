// Path: src/features/orgs/services/org.service.ts

import { ptkClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import type {
  V2OrganizationListResponse,
  V2OrganizationListItem,
  V2OrganizationCreateResponse,
  V2OrganizationCreateRequest,
} from '@/features/auth/types/v2';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface OrgMember {
  user_id:    string;
  user_email: string;
  user_name:  string | null;
  role:       'owner' | 'admin' | 'analyst' | 'viewer';
  is_active:  boolean;
  joined_at:  string;
}

export interface OrgLimits {
  max_members:         number | null;
  max_targets:         number | null;
  max_scans_per_month: number | null;
}

export interface Org {
  id:           string;
  name:         string;
  slug:         string;
  plan:         string;
  is_active:    boolean;
  owner_id:     string;
  description?: string;
  logo_url?:    string;
  website?:     string;
  industry?:    string;
  created_at?:  string;
  member_count?: number;
  my_role?:     string;
  limits?:      OrgLimits;
}

export interface CreateOrgPayload {
  name:        string;
  slug:        string;
  description?: string;
  plan?:       string;
  logo_url?:   string;
  website?:    string;
  industry?:   string;
}

export interface UpdateOrgPayload {
  name?:        string;
  description?: string;
  logo_url?:    string;
  website?:     string;
  industry?:    string;
}

export interface InvitePayload {
  email: string;
  role:  'admin' | 'analyst' | 'viewer';
}

export interface OrgStats {
  // core counts
  targets:         number;
  scans:           number;
  findings:        number;
  reports:         number;
  engagements:     number;
  clients:         number;
  members:         number;
  pending_invites: number;
  // context fields
  findings_by_severity: Record<string, number>;
  last_scan_at:         string | null;
  last_scan_tool:       string | null;
  members_by_role:      Record<string, number>;
}

export interface OrgActivityEvent {
  id:          number;
  user_id:     string | null;
  user_email:  string | null;
  category:    string;
  action:      string;
  level:       string;
  message:     string | null;
  detail:      Record<string, unknown> | null;
  created_at:  string;
}

// ─── V2 → Org adapter (maps V2 org list shape to legacy Org for UI compat) ─────

function mapV2OrgItemToOrg(item: V2OrganizationListItem): Org {
  const org = item.organization;
  const membership = item.membership;
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    plan: org.plan_id ?? 'free',  // V2 has plan_id, fallback to 'free'
    is_active: org.is_active,
    owner_id: org.owner_id,
    description: org.description ?? undefined,
    my_role: membership.role_id,
    // V2 doesn't provide these — not needed by OrgSwitcher
    // logo_url, website, industry, created_at, member_count, limits
  };
}

// ─── Service ─────────────────────────────────────────────────────────────────

export const orgService = {
  // V1 methods (kept for legacy onboarding page — will be removed later)
  async listMyOrgs(): Promise<Org[]> {
    const res = await ptkClient.get<Org[]>(API_ENDPOINTS.ORGS.LIST);
    return res.data;
  },

  async getOrg(id: string): Promise<Org> {
    try {
      const res = await ptkClient.get<any>(`/api/v2/organizations/${encodeURIComponent(id)}`);
      const orgData = res.data?.data || res.data;
      return {
        id: orgData.id || id,
        name: orgData.name || 'Organization',
        slug: orgData.slug || '',
        owner_id: orgData.owner_id || '',
        plan: (orgData.plan_id || 'free').toLowerCase(),
        is_active: orgData.is_active ?? true,
        created_at: orgData.created_at || new Date().toISOString(),
        member_count: orgData.member_count ?? 1,
        my_role: orgData.my_role ?? 'viewer',
      };
    } catch {
      const res = await ptkClient.get<Org>(API_ENDPOINTS.ORGS.GET(id));
      return res.data;
    }
  },

  async createOrg(payload: CreateOrgPayload): Promise<Org> {
    const res = await ptkClient.post<Org>(API_ENDPOINTS.ORGS.CREATE, payload);
    return res.data;
  },

  // V2 methods (used by OrgSwitcher)
  async listV2Orgs(): Promise<Org[]> {
    const res = await authServiceV2.listV2Organizations();
    return res.items.map(mapV2OrgItemToOrg);
  },

  async createV2Org(payload: { name: string; description?: string | null; plan?: string | null; data_residency?: string | null }): Promise<{ org: Org; orgId: string; workspaceId: string }> {
    const v2Payload: V2OrganizationCreateRequest = {
      name: payload.name,
      description: payload.description ?? null,
      plan: payload.plan ?? null,
      data_residency: payload.data_residency ?? null,
    };
    const res = await authServiceV2.createV2Organization(v2Payload);
    const org = mapV2OrgItemToOrg({
      organization: res.organization,
      membership: res.membership,
    });
    return {
      org,
      orgId: res.organization_id,
      workspaceId: res.workspace_id,
    };
  },

  async updateOrg(id: string, payload: UpdateOrgPayload): Promise<Org> {
    const res = await ptkClient.put<Org>(API_ENDPOINTS.ORGS.UPDATE(id), payload);
    return res.data;
  },

  async deleteOrg(id: string): Promise<void> {
    await ptkClient.delete(API_ENDPOINTS.ORGS.DELETE(id));
  },

  async listMembers(id: string): Promise<OrgMember[]> {
    const res = await ptkClient.get<any>(API_ENDPOINTS.ORGS.MEMBERS(id));
    // Backend uses paginated() — unwrap items array
    return Array.isArray(res.data) ? res.data : (res.data?.items ?? []);
  },

  async removeMember(orgId: string, userId: string): Promise<void> {
    await ptkClient.delete(API_ENDPOINTS.ORGS.REMOVE_MEMBER(orgId, userId));
  },

  async updateMemberRole(orgId: string, userId: string, role: string): Promise<void> {
    await ptkClient.put(API_ENDPOINTS.ORGS.MEMBER_ROLE(orgId, userId), { role });
  },

  async leaveOrg(id: string): Promise<void> {
    await ptkClient.delete(API_ENDPOINTS.ORGS.LEAVE(id));
  },

  async inviteMember(orgId: string, payload: InvitePayload): Promise<void> {
    await ptkClient.post(API_ENDPOINTS.ORGS.INVITE(orgId), payload);
  },

  async listInvitations(orgId: string): Promise<unknown[]> {
    const res = await ptkClient.get<any>(API_ENDPOINTS.ORGS.INVITATIONS(orgId));
    // Backend uses paginated() — unwrap items array
    return Array.isArray(res.data) ? res.data : (res.data?.items ?? []);
  },

  async revokeInvitation(orgId: string, invId: string): Promise<void> {
    await ptkClient.delete(API_ENDPOINTS.ORGS.REVOKE_INVITATION(orgId, invId));
  },

  async resendInvitation(orgId: string, invId: string): Promise<void> {
    await ptkClient.post(API_ENDPOINTS.ORGS.RESEND_INVITATION(orgId, invId), {});
  },

  async previewInvitation(token: string): Promise<{ org_id: string; org_name: string; org_slug: string; role: string; email?: string; expires_at: string }> {
    const res = await ptkClient.get(API_ENDPOINTS.ORGS.PREVIEW_INVITATION(token));
    const payload = (res.data as any)?.data || res.data;
    return payload as { org_id: string; org_name: string; org_slug: string; role: string; email?: string; expires_at: string };
  },

  async acceptInvitation(token: string): Promise<{ org_id: string; role: string }> {
    const res = await ptkClient.post<{ org_id: string; role: string }>(
      API_ENDPOINTS.ORGS.ACCEPT_INVITATION,
      { token },
    );
    return res.data;
  },

  async transferOwnership(orgId: string, newOwnerUserId: string): Promise<void> {
    await ptkClient.post(API_ENDPOINTS.ORGS.TRANSFER(orgId), { new_owner_user_id: newOwnerUserId });
  },

  async getStats(id: string): Promise<OrgStats> {
    const res = await ptkClient.get<OrgStats>(API_ENDPOINTS.ORGS.STATS(id));
    return res.data;
  },

  async getActivity(id: string, limit = 10): Promise<OrgActivityEvent[]> {
    const res = await ptkClient.get<OrgActivityEvent[]>(API_ENDPOINTS.ORGS.ACTIVITY(id, limit));
    return Array.isArray(res.data) ? res.data : [];
  },
};

export default orgService;
