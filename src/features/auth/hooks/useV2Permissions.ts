'use client';

import { useMemo } from 'react';
import { useV2Me } from '@/features/auth/hooks/use-auth-queries';
import { sessionStore } from '@/lib/store/sessionStore';

/**
 * V2 Permission Codes — EXACT codes from backend seeded catalog
 * (alembic migration d2e4f6a8b1c3_add_auth_v2_schema.py)
 * Do NOT invent codes — these must match backend role_permissions exactly.
 */
export const V2_PERMISSIONS = {
  // Organization
  ORG_READ:        'org.read',
  ORG_WRITE:       'org.write',
  ORG_MANAGE:      'org.manage',

  // Workspace
  WORKSPACE_READ:  'workspace.read',
  WORKSPACE_WRITE: 'workspace.write',

  // Membership
  MEMBER_READ:     'member.read',
  MEMBER_MANAGE:   'member.manage',

  // Invitation / Join
  INVITE_SEND:     'invite.send',
  JOIN_APPROVE:    'join.approve',

  // Domain
  DOMAIN_MANAGE:   'domain.manage',

  // Credential
  CREDENTIAL_READ:     'credential.read',
  CREDENTIAL_MANAGE:   'credential.manage',

  // Session
  SESSION_READ:   'session.read',
  SESSION_REVOKE: 'session.revoke',

  // Authorization
  ROLE_MANAGE:    'role.manage',

  // Billing
  PLAN_MANAGE:    'plan.manage',

  // Audit
  AUDIT_READ:     'audit.read',
} as const;

export type V2PermissionCode = typeof V2_PERMISSIONS[keyof typeof V2_PERMISSIONS];

/**
 * V2 Role identifiers — EXACT from backend
 * role_owner, role_admin, role_member, role_viewer
 * (Platform/system roles with org_id = NULL from migration seed)
 */
export const V2_ROLES = {
  OWNER:   'role_owner',
  ADMIN:   'role_admin',
  MEMBER:  'role_member',
  VIEWER:  'role_viewer',
} as const;

export type V2RoleId = typeof V2_ROLES[keyof typeof V2_ROLES];

/**
 * Derived capability interface — single source of truth for frontend UX gating.
 * Backend authorization remains the actual security authority; this is UX/visibility only.
 */
export interface V2Capabilities {
  /** Check if current identity has permission in active organization */
  can: (permission: V2PermissionCode) => boolean;

  /** Check if current identity has ANY of the given permissions in active org */
  canAny: (permissions: V2PermissionCode[]) => boolean;

  /** Check if current identity has ALL given permissions in active org */
  canAll: (permissions: V2PermissionCode[]) => boolean;

  /** Current active organization's membership role_id (e.g., 'role_owner') */
  activeRoleId: V2RoleId | null;

  /** Current active organization ID */
  activeOrgId: string | null;

  /** Whether user has an active V2 session */
  hasV2Session: boolean;

  /** Whether user is a personal user (no org membership) */
  isPersonal: boolean;

  /** Whether user is a member of the active organization (any role) */
  isOrgMember: boolean;

  /** Raw memberships from V2 /auth/me — for advanced use cases */
  memberships: Array<{
    id: string;
    org_id: string;
    role_id: string;
    workspace_id: string | null;
    status: string;
  }>;
}

/**
 * useV2Capabilities — Centralized frontend authorization/capability layer.
 *
 * Resolves permissions from:
 * 1. V2 session (identity_id, active_org_id from sessionStore)
 * 2. V2 /auth/me (memberships with role_id per org)
 * 3. Backend-seeded role_permissions catalog (data-driven, no hardcoded role checks)
 *
 * Key principles:
 * - NEVER use account_type === 'BUSINESS' for authorization
 * - NEVER store authorization globally as currentUser.role
 * - ALWAYS resolve from identity + active org + membership + role permissions
 * - Frontend is UX/visibility ONLY; backend is security authority
 * - Uses exact permission codes from backend catalog (V2_PERMISSIONS)
 */
export function useV2Capabilities(): V2Capabilities {
  const activeOrgId = sessionStore.getActiveOrgId();
  const identityId = sessionStore.getIdentityId();
  const hasV2Session = Boolean(identityId && sessionStore.getSessionId());

  // Fetch full V2 profile + memberships via React Query
  // Uses identityId from sessionStore as query key dependency
  const { data: me } = useV2Me(identityId);

  const memberships = useMemo(
    () => me?.memberships ?? [],
    [me?.memberships]
  );

  // Find the membership for the active organization
  const activeMembership = useMemo(
    () => memberships.find(m => m.org_id === activeOrgId && m.status === 'ACTIVE') ?? null,
    [memberships, activeOrgId]
  );

  const activeRoleId = activeMembership?.role_id ?? null;

  // Personal user = has V2 session but no active org/workspace
  const isPersonal = hasV2Session && activeOrgId === null && sessionStore.getActiveWorkspaceId() === null;

  // Org member = has V2 session AND active org (regardless of role)
  const isOrgMember = hasV2Session && activeOrgId !== null;

  // Permission check: resolve from active membership's role via role_permissions
  // This mirrors the backend OrganizationAuthorizationService.role_has_permission()
  // but runs client-side for UX gating only.
  // NOTE: We don't have the full role_permissions table on the frontend,
  // so we encode the seeded mapping here (owner/admin = all, member/viewer = read + invite.send).
  // If the backend catalog changes, this MUST be updated to match.
  const roleHasPermission = useMemo(
    () => (roleId: string | null, permission: V2PermissionCode): boolean => {
      if (!roleId) return false;

      // Seeded role → permission mapping from migration d2e4f6a8b1c3
      // Owner and Admin have ALL permissions
      if (roleId === V2_ROLES.OWNER || roleId === V2_ROLES.ADMIN) {
        return true;
      }

      // Member and Viewer have read-only + invite.send
      // Exact read-only permissions from migration:
      // org.read, workspace.read, member.read, credential.read, session.read, invite.send, audit.read
      const readOnlyPermissions: V2PermissionCode[] = [
        V2_PERMISSIONS.ORG_READ,
        V2_PERMISSIONS.WORKSPACE_READ,
        V2_PERMISSIONS.MEMBER_READ,
        V2_PERMISSIONS.CREDENTIAL_READ,
        V2_PERMISSIONS.SESSION_READ,
        V2_PERMISSIONS.INVITE_SEND,
        V2_PERMISSIONS.AUDIT_READ,
      ];

      return readOnlyPermissions.includes(permission);
    },
    []
  );

  const can = useMemo(
    () => (permission: V2PermissionCode): boolean => {
      return roleHasPermission(activeRoleId, permission);
    },
    [activeRoleId, roleHasPermission]
  );

  const canAny = useMemo(
    () => (permissions: V2PermissionCode[]): boolean => {
      return permissions.some(p => can(p));
    },
    [can]
  );

  const canAll = useMemo(
    () => (permissions: V2PermissionCode[]): boolean => {
      return permissions.every(p => can(p));
    },
    [can]
  );

  return {
    can,
    canAny,
    canAll,
    activeRoleId: activeRoleId as V2RoleId | null,
    activeOrgId,
    hasV2Session,
    isPersonal,
    isOrgMember,
    memberships: memberships.map(m => ({
      id: m.id,
      org_id: m.org_id,
      role_id: m.role_id,
      workspace_id: m.workspace_id ?? null,
      status: m.status,
    })),
  };
}

export default useV2Capabilities;