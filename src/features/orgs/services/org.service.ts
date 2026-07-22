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
};

export default orgService;
