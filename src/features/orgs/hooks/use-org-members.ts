// Path: src/features/orgs/hooks/use-org-members.ts

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orgService, type OrgMember, type InvitePayload } from '../services/org.service';

export const orgMemberQueryKeys = {
  all: ['organization-members'] as const,
  list: (orgId: string | null | undefined) => ['organization-members', orgId] as const,
  invitations: (orgId: string | null | undefined) => ['organization-invitations', orgId] as const,
};

export interface InvitationItem {
  id: string;
  email: string;
  target_email?: string;
  role: string;
  status?: string;
  expires_at: string;
  created_at?: string;
}

/**
 * Organization Members query with strict org-scoped cache isolation.
 * Automatically disabled when orgId is null or undefined.
 */
export function useOrgMembers(orgId: string | null | undefined) {
  return useQuery<OrgMember[], Error>({
    queryKey: orgMemberQueryKeys.list(orgId),
    queryFn: async () => {
      if (!orgId) return [];
      return orgService.listMembers(orgId);
    },
    enabled: Boolean(orgId),
    staleTime: 30_000,
  });
}

/**
 * Organization Invitations query with strict org-scoped cache isolation.
 * Automatically disabled when orgId is null/undefined or caller lacks permissions.
 */
export function useOrgInvitations(orgId: string | null | undefined, canManage: boolean = true) {
  return useQuery<InvitationItem[], Error>({
    queryKey: orgMemberQueryKeys.invitations(orgId),
    queryFn: async () => {
      if (!orgId || !canManage) return [];
      const list = await orgService.listInvitations(orgId);
      return (list || []) as InvitationItem[];
    },
    enabled: Boolean(orgId) && canManage,
    staleTime: 30_000,
  });
}

/**
 * Mutation to change member role via V2 membership PATCH /api/v2/memberships/{id}.
 */
export function useUpdateMemberRole(orgId: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ membershipId, newRole }: { membershipId: string; newRole: string }) => {
      await orgService.updateMemberRole(membershipId, newRole);
    },
    onSuccess: () => {
      if (orgId) {
        queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.list(orgId) });
      }
    },
  });
}

/**
 * Mutation to remove a member via V2 membership DELETE /api/v2/memberships/{id}.
 */
export function useRemoveMember(orgId: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (membershipId: string) => {
      await orgService.removeMember(membershipId);
    },
    onSuccess: () => {
      if (orgId) {
        queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.list(orgId) });
      }
    },
  });
}

/**
 * Mutation to invite a member.
 */
export function useInviteMember(orgId: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: InvitePayload) => {
      if (!orgId) throw new Error('Organization ID is required');
      await orgService.inviteMember(orgId, payload);
    },
    onSuccess: () => {
      if (orgId) {
        queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.invitations(orgId) });
        queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.list(orgId) });
      }
    },
  });
}

/**
 * Mutation to revoke an invitation.
 */
export function useRevokeInvitation(orgId: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (invitationId: string) => {
      if (!orgId) throw new Error('Organization ID is required');
      await orgService.revokeInvitation(orgId, invitationId);
    },
    onSuccess: () => {
      if (orgId) {
        queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.invitations(orgId) });
      }
    },
  });
}

/**
 * Mutation to resend an invitation.
 */
export function useResendInvitation(orgId: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (invitationId: string) => {
      if (!orgId) throw new Error('Organization ID is required');
      await orgService.resendInvitation(orgId, invitationId);
    },
    onSuccess: () => {
      if (orgId) {
        queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.invitations(orgId) });
      }
    },
  });
}

/**
 * Mutation to decline an invitation.
 */
export function useDeclineInvitation(orgId?: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (token: string) => {
      return orgService.declineInvitation(token);
    },
    onSuccess: () => {
      if (orgId) {
        queryClient.invalidateQueries({ queryKey: orgMemberQueryKeys.invitations(orgId) });
      }
    },
  });
}
