// Path: src/features/orgs/types/org.types.ts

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
