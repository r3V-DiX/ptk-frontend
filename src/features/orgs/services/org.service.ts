// Path: src/features/orgs/services/org.service.ts

import { ptkClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';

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
  created_at:   string;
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

// ─── Service ─────────────────────────────────────────────────────────────────

export const orgService = {
  async listMyOrgs(): Promise<Org[]> {
    const res = await ptkClient.get<Org[]>(API_ENDPOINTS.ORGS.LIST);
    return res.data;
  },

  async getOrg(id: string): Promise<Org> {
    const res = await ptkClient.get<Org>(API_ENDPOINTS.ORGS.GET(id));
    return res.data;
  },

  async createOrg(payload: CreateOrgPayload): Promise<Org> {
    const res = await ptkClient.post<Org>(API_ENDPOINTS.ORGS.CREATE, payload);
    return res.data;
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

  async previewInvitation(token: string): Promise<{ org_id: string; org_name: string; org_slug: string; role: string; expires_at: string }> {
    const res = await ptkClient.get(API_ENDPOINTS.ORGS.PREVIEW_INVITATION(token));
    return res.data as { org_id: string; org_name: string; org_slug: string; role: string; expires_at: string };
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
