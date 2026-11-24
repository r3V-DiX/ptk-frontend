// Path: src/features/orgs/services/org.service.ts

import { ptkClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import type {
  V2OrganizationListItem,
  V2OrganizationCreateRequest,
} from '@/features/auth/types/v2';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface OrgMember {
  membership_id?: string;
  membershipId?:  string;
  user_id:        string;
  user_email:     string;
  user_name:      string | null;
  role:           'owner' | 'admin' | 'analyst' | 'viewer';
  role_id?:       string;
  is_active:      boolean;
  joined_at:      string;
}

export const V2_ROLE_MAP = {
  OWNER:   'role_owner',
  ADMIN:   'role_admin',
  ANALYST: 'role_member',
  MEMBER:  'role_member',
  VIEWER:  'role_viewer',
} as const;

export function mapV2RoleIdToRole(roleId: string | null | undefined): 'owner' | 'admin' | 'analyst' | 'viewer' {
  if (!roleId) return 'viewer';
  const clean = roleId.toLowerCase().trim();
  if (clean === 'role_owner' || clean === 'owner') return 'owner';
  if (clean === 'role_admin' || clean === 'admin') return 'admin';
  if (clean === 'role_member' || clean === 'member' || clean === 'role_analyst' || clean === 'analyst') return 'analyst';
  if (clean === 'role_viewer' || clean === 'viewer') return 'viewer';
  return 'viewer';
}

export function mapRoleToV2RoleId(role: string): string {
  const clean = role.toLowerCase().trim();
  if (clean === 'owner' || clean === 'role_owner') return 'role_owner';
  if (clean === 'admin' || clean === 'role_admin') return 'role_admin';
  if (clean === 'analyst' || clean === 'member' || clean === 'role_member' || clean === 'role_analyst') return 'role_member';
  if (clean === 'viewer' || clean === 'role_viewer') return 'role_viewer';
  return 'role_member';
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
  is_archived?: boolean;
  archived_at?: string | null;
  archived_by?: string | null;
  deleted_at?:  string | null;
  deleted_by?:  string | null;
  version?:     number;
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
  slug?:       string;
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
  role:  'admin' | 'analyst' | 'viewer' | 'role_admin' | 'role_member' | 'role_viewer';
}

export interface V2InvitationPreview {
  org_id:        string;
  org_name:      string;
  org_slug:      string;
  role:          string;
  target_email?: string;
  email?:        string;
  expires_at:    string;
}

export interface V2InvitationAcceptResult {
  membership_id: string;
  org_id:        string;
  org_name?:     string;
  org_slug?:     string;
  role_id?:      string;
  role?:         string;
  workspace_id?: string;
}

export interface V2InvitationDeclineResult {
  invitation_id: string;
  org_id:        string;
  status:        string;
}

export interface OrgStats {
  targets:         number;
  scans:           number;
  findings:        number;
  reports:         number;
  engagements:     number;
  clients:         number;
  members:         number;
  pending_invites: number;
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

// ─── V2 → Org adapter (maps V2 org list shape to Org for UI compat) ───────────

function mapV2OrgItemToOrg(item: V2OrganizationListItem): Org {
  const org = item.organization;
  const membership = item.membership;
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    plan: org.plan_id ?? 'free',
    is_active: org.is_active,
    is_archived: (org as any).is_archived ?? false,
    archived_at: (org as any).archived_at ?? null,
    archived_by: (org as any).archived_by ?? null,
    deleted_at: (org as any).deleted_at ?? null,
    deleted_by: (org as any).deleted_by ?? null,
    version: (org as any).version,
    owner_id: org.owner_id,
    description: org.description ?? undefined,
    logo_url: org.logo_url ?? undefined,
    website: org.website ?? undefined,
    industry: org.industry ?? undefined,
    my_role: membership.role_id,
  };
}

// ─── Service ─────────────────────────────────────────────────────────────────

export const orgService = {
  // ── Organization Listing & Creation (V2) ───────────────────────────────────

  async listMyOrgs(): Promise<Org[]> {
    return this.listV2Orgs();
  },

  async listV2Orgs(): Promise<Org[]> {
    const res = await authServiceV2.listV2Organizations();
    return res.items.map(mapV2OrgItemToOrg);
  },

  async getOrg(id: string): Promise<Org> {
    const res = await ptkClient.get<any>(API_ENDPOINTS.ORGS.GET(id));
    const orgData = res.data?.data || res.data;
    return {
      id: orgData.id || id,
      name: orgData.name || 'Organization',
      slug: orgData.slug || '',
      owner_id: orgData.owner_id || '',
      plan: (orgData.plan_id || 'free').toLowerCase(),
      is_active: orgData.is_active ?? true,
      is_archived: orgData.is_archived ?? false,
      archived_at: orgData.archived_at ?? null,
      archived_by: orgData.archived_by ?? null,
      deleted_at: orgData.deleted_at ?? null,
      deleted_by: orgData.deleted_by ?? null,
      version: orgData.version,
      created_at: orgData.created_at || new Date().toISOString(),
      member_count: orgData.member_count ?? 1,
      my_role: orgData.my_role ?? 'viewer',
      description: orgData.description ?? undefined,
      logo_url: orgData.logo_url ?? undefined,
      website: orgData.website ?? undefined,
      industry: orgData.industry ?? undefined,
    };
  },

  async createOrg(payload: CreateOrgPayload): Promise<Org> {
    const res = await this.createV2Org({
      name: payload.name,
      description: payload.description ?? null,
      logo_url: payload.logo_url ?? null,
      website: payload.website ?? null,
      industry: payload.industry ?? null,
      plan: payload.plan ?? null,
    });
    return res.org;
  },

  async createV2Org(payload: {
    name: string;
    description?: string | null;
    logo_url?: string | null;
    website?: string | null;
    industry?: string | null;
    plan?: string | null;
    data_residency?: string | null;
  }): Promise<{ org: Org; orgId: string; workspaceId: string }> {
    const v2Payload: V2OrganizationCreateRequest = {
      name: payload.name,
      description: payload.description ?? null,
      logo_url: payload.logo_url ?? null,
      website: payload.website ?? null,
      industry: payload.industry ?? null,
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
    const res = await ptkClient.patch<Org>(API_ENDPOINTS.ORGS.UPDATE(id), payload);
    return res.data;
  },

  // ── Membership Management (V2 Exclusively) ─────────────────────────────────

  async listMembers(id: string): Promise<OrgMember[]> {
    const res = await ptkClient.get<any>(API_ENDPOINTS.MEMBERSHIPS_V2.LIST(id));
    const payload = res.data?.data || res.data;
    const items: any[] = Array.isArray(payload) ? payload : (payload?.items ?? []);
    return items.map((m: any) => {
      const role = mapV2RoleIdToRole(m.role_id || m.role);
      const joinedAt = m.joined_at || m.created_at || new Date().toISOString();
      const isActive = typeof m.is_active === 'boolean'
        ? m.is_active
        : (m.status ? m.status.toLowerCase() === 'active' : true);
      const identityId = m.identity_id || m.user_id || m.id;
      const rawEmail = m.user_email || m.email || m.primary_email;
      const email = rawEmail && !rawEmail.endsWith('@member')
        ? rawEmail
        : (identityId.includes('@') ? identityId : '');
      const rawName = m.user_name || m.name || m.display_name;
      const name = (rawName && !rawName.includes('-') && rawName.length < 50)
        ? rawName
        : (email && email.includes('@') ? email.split('@')[0] : 'Team Member');
      return {
        membership_id: m.id,
        membershipId:  m.id,
        user_id:        identityId,
        user_email:     email || (identityId.includes('@') ? identityId : 'member@workspace.local'),
        user_name:      name,
        role,
        role_id:        m.role_id || (m.role ? mapRoleToV2RoleId(m.role) : 'role_member'),
        is_active:      isActive,
        joined_at:      joinedAt,
      };
    });
  },

  async removeMember(orgIdOrMembershipId: string, maybeMembershipId?: string): Promise<void> {
    const membershipId = maybeMembershipId ?? orgIdOrMembershipId;
    await ptkClient.delete(API_ENDPOINTS.MEMBERSHIPS_V2.DELETE(membershipId));
  },

  async updateMemberRole(membershipIdOrOrgId: string, roleOrMembershipId: string, maybeRole?: string): Promise<void> {
    const membershipId = maybeRole !== undefined ? roleOrMembershipId : membershipIdOrOrgId;
    const role = maybeRole !== undefined ? maybeRole : roleOrMembershipId;
    const v2RoleId = mapRoleToV2RoleId(role);
    await ptkClient.patch(API_ENDPOINTS.MEMBERSHIPS_V2.UPDATE_ROLE(membershipId), { role_id: v2RoleId });
  },

  async createMembership(orgId: string, identityId: string, roleId?: string, workspaceId?: string): Promise<any> {
    const res = await ptkClient.post(API_ENDPOINTS.MEMBERSHIPS_V2.CREATE(orgId), {
      identity_id: identityId,
      role_id: roleId ? mapRoleToV2RoleId(roleId) : 'role_member',
      workspace_id: workspaceId || null,
    });
    return res.data;
  },

  // ── Invitations (V2 Exclusively) ───────────────────────────────────────────

  async inviteMember(orgId: string, payload: InvitePayload): Promise<unknown> {
    const roleId = mapRoleToV2RoleId(payload.role);
    const res = await ptkClient.post<any>(API_ENDPOINTS.INVITATIONS_V2.CREATE(orgId), {
      email: payload.email,
      role: roleId,
    });
    return (res.data as any)?.data ?? res.data;
  },

  async listInvitations(orgId: string, limit = 50, offset = 0, status?: string): Promise<unknown[]> {
    const res = await ptkClient.get<any>(API_ENDPOINTS.INVITATIONS_V2.LIST(orgId, limit, offset, status));
    const rawItems = Array.isArray(res.data) ? res.data : ((res.data as any)?.data ?? (res.data as any)?.items ?? []);
    return (Array.isArray(rawItems) ? rawItems : []).map((item: any) => ({
      ...item,
      email: item.target_email || item.email,
    }));
  },

  async revokeInvitation(orgId: string, invId: string): Promise<void> {
    await ptkClient.delete(API_ENDPOINTS.INVITATIONS_V2.REVOKE(orgId, invId));
  },

  async resendInvitation(orgId: string, invId: string): Promise<void> {
    await ptkClient.post(API_ENDPOINTS.INVITATIONS_V2.RESEND(orgId, invId), {});
  },

  async previewInvitation(token: string): Promise<V2InvitationPreview> {
    const res = await ptkClient.get(API_ENDPOINTS.INVITATIONS_V2.PREVIEW(token));
    const payload = (res.data as any)?.data || res.data;
    const targetEmail = payload?.target_email || payload?.email;
    return {
      ...payload,
      target_email: targetEmail,
      email: targetEmail,
    } as V2InvitationPreview;
  },

  async acceptInvitation(token: string): Promise<V2InvitationAcceptResult> {
    const res = await ptkClient.post<any>(
      API_ENDPOINTS.INVITATIONS_V2.ACCEPT,
      { token },
    );
    const payload = (res.data as any)?.data || res.data;
    return payload as V2InvitationAcceptResult;
  },

  async declineInvitation(token: string): Promise<V2InvitationDeclineResult> {
    const res = await ptkClient.post<any>(
      API_ENDPOINTS.INVITATIONS_V2.DECLINE,
      { token },
    );
    const payload = (res.data as any)?.data || res.data;
    return payload as V2InvitationDeclineResult;
  },

  // ── Organization Lifecycle (V2 Exclusively) ────────────────────────────────

  async deleteOrg(id: string, expectedVersion?: number): Promise<void> {
    const config = typeof expectedVersion === 'number'
      ? { params: { expected_version: expectedVersion } }
      : undefined;
    await ptkClient.delete(API_ENDPOINTS.ORGS.DELETE(id), config);
  },

  async leaveOrg(id: string): Promise<void> {
    await ptkClient.delete(API_ENDPOINTS.ORGS.LEAVE(id));
  },

  async transferOwnership(orgId: string, newOwnerId: string, expectedVersion?: number): Promise<any> {
    const payload: { new_owner_id: string; expected_version?: number } = {
      new_owner_id: newOwnerId,
    };
    if (typeof expectedVersion === 'number') {
      payload.expected_version = expectedVersion;
    }
    const res = await ptkClient.post<any>(API_ENDPOINTS.ORGS.TRANSFER(orgId), payload);
    return res.data?.data || res.data;
  },

  async archiveOrg(id: string, expectedVersion?: number): Promise<any> {
    const payload = typeof expectedVersion === 'number' ? { expected_version: expectedVersion } : {};
    const res = await ptkClient.post<any>(API_ENDPOINTS.ORGS.ARCHIVE(id), payload);
    return res.data?.data || res.data;
  },

  async suspendOrg(id: string, expectedVersion?: number): Promise<any> {
    const payload = typeof expectedVersion === 'number' ? { expected_version: expectedVersion } : {};
    const res = await ptkClient.post<any>(API_ENDPOINTS.ORGS.SUSPEND(id), payload);
    return res.data?.data || res.data;
  },

  async reactivateOrg(id: string, expectedVersion?: number): Promise<any> {
    const payload = typeof expectedVersion === 'number' ? { expected_version: expectedVersion } : {};
    const res = await ptkClient.post<any>(API_ENDPOINTS.ORGS.REACTIVATE(id), payload);
    return res.data?.data || res.data;
  },

  async restoreOrg(id: string, expectedVersion?: number): Promise<any> {
    return this.reactivateOrg(id, expectedVersion);
  },

  async getStats(id: string): Promise<OrgStats> {
    const res = await ptkClient.get<any>(API_ENDPOINTS.ORGS.STATS(id));
    const payload = res.data?.data || res.data;
    return payload as OrgStats;
  },

  async getActivity(id: string, limit = 25, offset = 0, category?: string): Promise<OrgActivityEvent[]> {
    const res = await ptkClient.get<any>(API_ENDPOINTS.ORGS.ACTIVITY(id, limit, offset, category));
    const rawItems = Array.isArray(res.data) ? res.data : (res.data?.data ?? res.data?.items ?? []);
    return Array.isArray(rawItems) ? rawItems : [];
  },
};

export default orgService;
